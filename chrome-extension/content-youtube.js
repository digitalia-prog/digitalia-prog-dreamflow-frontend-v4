(() => {
  "use strict";

  if (location.origin !== 'https://www.youtube.com' || window !== window.top || globalThis.ugcYT012) return;
  const VERSION = "0.1.12";
  const APP_URL = "https://www.ugcgrowth.io";
  const BUTTON_ID = "ugc-growth-youtube-button";
  const WRAPPER_ID = "ugc-growth-youtube-wrapper";

  function cleanText(value) {
    return String(value || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
  }

  function isSupportedPage() {
    return window.location.pathname === "/watch" || window.location.pathname.startsWith("/shorts/");
  }

  function getPlatform() {
    return window.location.pathname.startsWith("/shorts/") ? "youtube_shorts" : "youtube";
  }

  function getVideoId() {
    if (window.location.pathname.startsWith("/shorts/")) {
      return window.location.pathname.split("/").filter(Boolean)[1] || "";
    }
    try {
      return new URL(window.location.href).searchParams.get("v") || "";
    } catch {
      return "";
    }
  }

  function meaningful(value) {
    const text = cleanText(value);
    return /[\p{L}\p{N}]/u.test(text) ? text : "";
  }
  function shortsRoot() {
    return document.querySelector('ytd-reel-video-renderer[is-active], ytd-reel-video-renderer[active]');
  }
  function scopedText(root, selectors, limit) {
    if (!root) return "";
    for (const selector of selectors) {
      const el = root.querySelector(selector);
      const text = meaningful(el?.innerText || el?.textContent);
      if (text) return text.slice(0, limit);
    }
    return "";
  }
  function findTitle() {
    if (getPlatform() === "youtube_shorts") {
      const short = scopedText(shortsRoot(), ['h2', '#video-title', 'yt-shorts-video-title-view-model'], 300);
      if (short) return short;
      return meaningful(document.title.replace(/^\(\d+\)\s*/, "").replace(/\s*-\s*YouTube\s*$/i, "")).slice(0, 300);
    }
    return scopedText(document, ['h1.ytd-watch-metadata yt-formatted-string','h1 yt-formatted-string','h1'], 300) || meaningful(document.title.replace(/\s*-\s*YouTube\s*$/i, "")).slice(0, 300);
  }
  function findChannelName() {
    if (getPlatform() === "youtube_shorts") {
      const name = scopedText(shortsRoot(), ['#channel-name a', '#channel-name', 'a[href^="/@"]', 'yt-reel-channel-bar-view-model a'], 150);
      if (name) return name;
      const handle = findTitle().match(/^(@[\p{L}\p{N}_.-]+)(?:\s|$)/u);
      return handle?.[1] || "";
    }
    return scopedText(document, ['#owner #channel-name a','#channel-name a','ytd-channel-name a'], 150);
  }
  function findDescription() {
    if (getPlatform() === "youtube_shorts") {
      return scopedText(shortsRoot(), ['#description-inline-expander','#description','yt-shorts-description-view-model'], 8000);
    }
    return scopedText(document, ['#description-inline-expander','#description','ytd-text-inline-expander'], 8000);
  }

  function encodePayload(data) {
    const json = JSON.stringify(data);
    return window.btoa(
      encodeURIComponent(json).replace(/%([0-9A-F]{2})/g, (_, hex) =>
        String.fromCharCode(parseInt(hex, 16))
      )
    );
  }

  function extractData() {
    const platform = getPlatform();
    return {
      sourcePlatform: platform,
      platform,
      source: "extension",
      sourceUrl: window.location.href,
      advertiserName: findChannelName(),
      adText: findDescription(),
      callToAction: "",
      landingPage: "",
      creativeUrl: "",
      posterUrl: "",
      creativeType: "video",
      title: findTitle(),
      videoId: getVideoId(),
      capturedAt: new Date().toISOString()
    };
  }

  function openInUgcGrowth() {
    const data = extractData();
    const params = new URLSearchParams({
      source: "extension",
      platform: data.platform,
      payload: encodePayload(data)
    });
    console.log(`[UGC Growth ${VERSION}] YouTube envoyé :`, data);
    window.open(`${APP_URL}/dashboard/import-ad?${params.toString()}`, "_blank");
  }

  function removeButton() {
    document.getElementById(WRAPPER_ID)?.remove();
  }

  // UGC_YT_ICON_019
  removeButton();
  let armed = null, recording = null;
  function activeVideo(expected = null) {
    if(document.hidden) throw Error("Onglet YouTube masqué. Gardez-le au premier plan.");
    const root = getPlatform() === 'youtube_shorts' ? shortsRoot() : document.querySelector('#movie_player');
    if (!root) throw Error('Lecteur YouTube introuvable. Ouvrez la vidéo puis actualisez la page.');
    if (root.matches('.ad-showing,.ad-interrupting') || root.querySelector('.ad-showing,.ad-interrupting'))
      throw Error('Attendez la fin de la publicité ou rechargez le lecteur.');
    const candidates = [...root.querySelectorAll('video')].filter(v => {
      const r=v.getBoundingClientRect();
      if(Math.min(innerWidth,r.right)-Math.max(0,r.left)<=80 ||
         Math.min(innerHeight,r.bottom)-Math.max(0,r.top)<=80) return false;
      for(let node=v;node;node=node.parentElement){
        const css=getComputedStyle(node);
        if(css.display==='none'||css.visibility==='hidden'||css.opacity==='0')return false;
        if(node===root)break;
      }
      return true;
    });
    if(!candidates.length)throw Error("Lecteur hors écran ou masqué. Revenez sur la vidéo.");
    const primary=candidates.filter(v=>v.matches('video.html5-main-video'));
    const v=primary.length===1 ? primary[0] : candidates.length===1 ? candidates[0] : null;
    if(!v || candidates.some(other=>other!==v && !other.paused && !other.ended))
      throw Error("Plusieurs vidéos dans le lecteur YouTube. Arrêtez la seconde lecture.");
    if(expected && expected!==v)throw Error("YouTube a remplacé le lecteur. Capture interrompue.");
    // A verified, unchanged player may buffer briefly. The worker enforces a stall timeout.
    if(v.readyState<2 && !(expected && recording?.v===v && v.readyState===1))
      throw Error("Vidéo en chargement. Attendez la reprise puis cliquez sur Test 12.");
    if (v.mediaKeys || !Number.isFinite(v.duration) || v.duration<2 || !v.videoWidth)
      throw Error('Lecture protégée, en direct ou indisponible.');
    if(v.muted || !v.volume || v.playbackRate!==1) throw Error('Activez le son et la vitesse normale.');
    return v;
  }
  function verify(item) {
    if(!item || item.id!==getVideoId() || item.v!==activeVideo(item.v) || item.src!==item.v.currentSrc ||
       Math.abs(item.d-item.v.duration)>0.6) throw Error('Vidéo modifiée ou indisponible. Recommencez.');
  }
  function release() {
    const r=recording;
    if(!r)return;
    recording=null;
    clearTimeout(r.guard);
    r.v.removeEventListener('seeking',r.seek);
    r.v.removeEventListener('ended',r.finish);
    r.v.loop=r.loop;
    document.getElementById(WRAPPER_ID)?.remove();
    injectButton();
  }
  // Called only inside this extension's isolated world.
  globalThis.ugcYT012 = async m => {
    try {
      if(m.type==='UGC_DIRECT_INSPECT_V2'){
        if(m.build!==VERSION) throw Error('Versions différentes. Rechargez UGC Growth et cet onglet.');
        if(!isSupportedPage() || getVideoId()!==m.videoId) throw Error('La vidéo a changé. Réessayez sur la vidéo ouverte.');

        if(recording || armed) throw Error("Capture en cours");
        const v=activeVideo(), id=getVideoId();
        if(!/^[A-Za-z0-9_-]{11}$/.test(id)) throw Error("Vidéo inconnue");
        const a={id,v,src:v.currentSrc,d:v.duration};
        if(!window.confirm("Autoriser UGC Growth à enregistrer tout cet onglet et son audio depuis le début (2 min 45 max) et à les envoyer pour analyse ?")) throw Error("Capture annulée");
        verify(a);
        if(document.hidden)throw Error("Onglet masqué.");
        v.pause();
        v.currentTime=0;
        const end=Date.now()+8000;
        while(v.seeking || v.readyState<2 || v.currentTime>0.5){
          if(Date.now()>end) throw Error("Retour au début impossible");
          await new Promise(r=>setTimeout(r,100));
        }
        verify(a);
        const data=extractData();
        armed={...a,until:Date.now()+10000};
        const current=armed;current.inspecting=true;
        setTimeout(()=>{if(armed===current){armed=null;injectButton();}},10000);
        document.getElementById(WRAPPER_ID)?.remove();
        return {ok:true,build:VERSION,data:{...data,seconds:armed.d}};
      }
      if(m.type==='UGC_DIRECT_PLAY_V2'){
        const a=armed; armed=null;
        if(!a || Date.now()>a.until || recording) throw Error('Autorisation expirée.');
        verify(a);
        const v=a.v;
        const r={...a,token:m.token,loop:v.loop,limit:Math.min(a.d,165),bad:false,done:false};
        recording=r;
        r.guard=setTimeout(()=>{if(recording===r)release();},185000);
        document.getElementById(WRAPPER_ID)?.remove();
        v.loop=false;
        v.pause();
        const deadline=Date.now()+4500;
        while(v.seeking || v.readyState<2) {
          if(Date.now()>deadline || recording!==r) throw Error('Retour au début impossible.');
          await new Promise(resolve=>setTimeout(resolve,80));
        }
        verify(r);
        if(v.currentTime>0.5) throw Error('Le lecteur ne repart pas du début.');
        r.seek=()=>{if(!r.done)r.bad=true;};
        r.finish=()=>{r.done=true;};
        v.addEventListener('seeking',r.seek);
        v.addEventListener('ended',r.finish);
        await Promise.race([v.play(),new Promise((_,reject)=>setTimeout(()=>reject(Error('Lecture bloquée.')),4000))]);
        return {ok:true};
      }
      const r=recording;
      if(!r || r.token!==m.token) throw Error('Capture YouTube inactive.');
      if(m.type==='UGC_DIRECT_RELEASE_V2'){ release();return {ok:true}; }
      const deadline=Date.now()+1800;
      while(r.v.readyState<2 && !r.done){
        if(recording!==r || document.hidden || getVideoId()!==r.id ||
           r.bad || r.v.mediaKeys || (r.v.currentSrc && r.v.currentSrc!==r.src))
          throw Error("Lecture modifiée pendant le chargement.");
        if(Date.now()>deadline)
          throw Error("Test 12b : lecteur bloqué, état "+r.v.readyState);
        await new Promise(resolve=>setTimeout(resolve,80));
      }
      if(recording!==r) throw Error("Capture annulée.");
      verify(r);
      const time=r.v.currentTime;
      if(r.bad || (r.v.paused && !r.v.ended && !r.done)) throw Error('Lecture déplacée ou interrompue.');
      if(time>=r.limit-0.12 || r.done){
        if(time<r.limit-0.6) throw Error('Vidéo interrompue.');
        r.done=true;r.v.pause();
      }
      return {ok:true,url:location.href,time,duration:r.limit,done:r.done,token:r.token};
    } catch(e) {
      if(m.type==='UGC_DIRECT_PLAY_V2'){release();injectButton();}
      return {ok:false,error:String(e.message || e)};
    }
  };

  function injectButton() {
    if(recording || armed?.inspecting) return;
    if (!isSupportedPage()) {
      removeButton();
      return;
    }
    if (document.getElementById(BUTTON_ID)) return;

    const wrapper = document.createElement("div");
    wrapper.id = WRAPPER_ID;
    wrapper.style.position = "fixed";
    wrapper.style.right = "20px";
    wrapper.style.bottom = "22px";
    wrapper.style.zIndex = "2147483647";

    const button = document.createElement("button");
    button.id = BUTTON_ID;
    button.type = "button";
    button.textContent = "✦ Analyser avec UGC Growth";
    button.style.border = "1px solid rgba(168,85,247,.45)";
    button.style.borderRadius = "14px";
    button.style.padding = "12px 16px";
    button.style.background = "linear-gradient(135deg,#11111b,#6d28d9)";
    button.style.color = "#fff";
    button.style.fontWeight = "700";
    button.style.fontSize = "14px";
    button.style.cursor = "pointer";
    button.style.boxShadow = "0 12px 30px rgba(0,0,0,.28)";
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      openInUgcGrowth();
    });

    button.textContent = "Analyser par lien";

    const note=document.createElement("div");
    note.textContent="UGC Growth 0.1.12 · Test 12b · Pour capturer cet onglet et son audio, cliquez sur UGC Growth · Test 12 dans Chrome puis confirmez.";
    Object.assign(note.style,{font:"12px/1.35 system-ui",color:"#eee"});
    Object.assign(wrapper.style,{display:"grid",gap:"6px",width:"240px",padding:"10px",background:"#18181bee",borderRadius:"16px"});
    wrapper.append(button,note);
    document.documentElement.appendChild(wrapper);
    console.log(`[UGC Growth ${VERSION}] Bouton YouTube chargé.`);
  }

  let lastUrl = window.location.href;
  function refresh() {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      removeButton();
    }
    injectButton();
  }

  const observer = new MutationObserver(() => {
    clearTimeout(window.__ugcGrowthYoutubeTimer);
    window.__ugcGrowthYoutubeTimer = setTimeout(refresh, 200);
  });

  observer.observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("yt-navigate-finish", refresh);
  window.addEventListener("popstate", refresh);
  window.addEventListener("load", refresh);

  console.log(`[UGC Growth ${VERSION}] Script chargé.`);
  refresh();
})();
