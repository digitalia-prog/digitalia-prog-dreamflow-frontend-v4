(() => {
  "use strict";

  const VERSION = "instagram-v190-caption-integrity";
  const APP_URL = "http://localhost:3000";
  const BUTTON_ID = "ugc-growth-instagram-button";
  const WRAPPER_ID = "ugc-growth-instagram-wrapper";

  function cleanText(value) {
    return String(value || "")
      .replace(/\u00a0/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function isSupportedPage() {
    const path = window.location.pathname;
    return (
      path.startsWith("/reel/") ||
      path.startsWith("/reels/") ||
      path.startsWith("/p/") ||
      path.startsWith("/tv/")
    );
  }

  function isReel() {
    const path = window.location.pathname;
    return path.startsWith("/reel/") || path.startsWith("/reels/");
  }

  function metaContent(property) {
    const el =
      document.querySelector(`meta[property="${property}"]`) ||
      document.querySelector(`meta[name="${property}"]`);
    return cleanText(el?.getAttribute("content"));
  }

  function samePostMetadata() {
    const ref = metaContent("og:url") || document.querySelector('link[rel="canonical"]')?.href || "";
    if (!ref) return false;
    if (/(?:photos et vidéos Instagram|Instagram photos and videos|Voir les photos et vidéos Instagram|See Instagram photos and videos|\bfollowers\b.{0,70}\b(?:following|posts|publications|suivis)\b)/iu.test(metaContent("og:title")+" "+metaContent("og:description"))) return false;
    try {
      const postId = u => new URL(u, location.href).pathname.match(/^\/(?:p|reels?|tv)\/([^/]+)/)?.[1];
      return Boolean(postId(ref) && postId(ref) === postId(location.href));
    } catch { return false; }
  }

  function activeArticle() {
    const visible = [...document.querySelectorAll("article")].filter(a => {
      const r = a.getBoundingClientRect();
      return r.width > 100 && r.height > 100 && r.bottom > 0 && r.top < innerHeight;
    });
    return visible.length === 1 ? visible[0] : null;
  }

  function profileHandle(value) {
    const v = cleanText(value).replace(/^@/, "");
    return /^[A-Za-z0-9._]{1,30}$/.test(v) && !/^(?:profile|profil|explore|accounts|direct|reels?|p|tv|instagram)$/i.test(v) ? v : "";
  }

  function findUsername() {
    if (samePostMetadata()) {
      const title = metaContent("og:title");
      const handle = title.match(/\(@([A-Za-z0-9._]{1,30})\)/)?.[1];
      if (profileHandle(handle)) return profileHandle(handle);
      const raw=metaContent("og:description") || metaContent("description");
      const author=raw.match(/^\s*[\d.,\s]+[KMB]?\s*(?:likes?|j’aime|j'aime)\s*,\s*[\d.,\s]+[KMB]?\s*(?:comments?|commentaires?)\s*[-–—]\s*([A-Za-z0-9._]{1,30})\s+(?:on|le|el|am)\s+/iu)?.[1];
      if (profileHandle(author)) return profileHandle(author);
    }
    const article = activeArticle();
    if (!article) return "";
    const nodes = [...article.querySelectorAll('header a[href^="/"]')];
    const handles = [...new Set(nodes.map(a => profileHandle((a.getAttribute("href") || "").match(/^\/([A-Za-z0-9._]{1,30})\/?$/)?.[1])).filter(Boolean))];
    return handles.length === 1 ? handles[0] : "";
  }

  function findCaption() {
    if (samePostMetadata()) {
      const raw=metaContent("og:description") || metaContent("description");
      const quoted=raw.match(/^[\s\S]*?:\s*["“]([\s\S]+)["”]\.?\s*$/u);
      if (quoted?.[1]) return cleanText(quoted[1]).slice(0,8000);
    }
    // Only explicit caption nodes; never fall back to the full article.
    const article = activeArticle();
    if (article) {
      const candidates = [...article.querySelectorAll('h1, [data-testid="post-caption"], [data-testid="caption"]')]
        .map(n => cleanText(n.textContent)).filter(Boolean);
      const unique = [...new Set(candidates)];
      if (unique.length === 1) return unique[0].slice(0,8000);
    }
    if (samePostMetadata()) {
      const raw = metaContent("og:description") || metaContent("description");
      // Instagram Open Graph often wraps the author caption after a colon in quotes.
      const quoted = raw.match(/:\s*["“]([\s\S]+)["”]\.?\s*$/u);
      if (quoted?.[1]) return cleanText(quoted[1]).slice(0,8000);
    }
    return ""; // unavailable is preferable to unrelated comments
  }

  function isUsableHttpUrl(value) {
    if (!value) return false;
    try {
      const url = new URL(value, window.location.href);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }

  function findCreativeMedia() {
    const article = activeArticle();
    const videos = article ? [...article.querySelectorAll("video")] : [];
    if (videos.length === 1) {
      const v = videos[0];
      const urls = [v.currentSrc, v.src, v.getAttribute("src"), v.querySelector("source")?.src];
      const direct = urls.find(isUsableHttpUrl);
      if (direct) return { url: direct, type: "video" };
    }
    if (samePostMetadata()) {
      const ogVideo = metaContent("og:video:secure_url") || metaContent("og:video:url") || metaContent("og:video");
      if (isUsableHttpUrl(ogVideo)) return { url: ogVideo, type: "video" };
    }
    if (isReel() || videos.length) return {url:"", type:"video"};
    // /p/ can be a reel, carousel or photo. An OG cover alone cannot establish type.
    return {url:"", type:"unknown"};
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
    const creative = findCreativeMedia();

    return {
      sourcePlatform: "instagram",
      platform: "instagram",
      source: "extension",
      sourceUrl: window.location.href,
      advertiserName: findUsername(),
      adText: findCaption(),
      callToAction: "",
      landingPage: "",
      creativeUrl: creative.url,
      posterUrl: creative.type === "video" && samePostMetadata() ? metaContent("og:image") : "",
      creativeType: creative.type,
      title: "", // full OG title repeats caption and is not an independent title
      capturedAt: new Date().toISOString()
    };
  }

  function openInUgcGrowth() {
    const data = extractData();

    try {
      const params = new URLSearchParams({
        source: "extension",
        platform: "instagram",
        payload: encodePayload(data)
      });

      console.log(`[UGC Growth ${VERSION}] Instagram envoyé :`, data);

      window.open(
        `${APP_URL}/dashboard/import-ad?${params.toString()}`,
        "_blank"
      );
    } catch (error) {
      console.error("[UGC Growth] Impossible d’envoyer le contenu Instagram :", error);
      window.alert("UGC Growth n’a pas réussi à envoyer ce contenu Instagram.");
    }
  }

  function removeButton() {
    document.getElementById(WRAPPER_ID)?.remove();
  }

  function injectButton() {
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

    wrapper.appendChild(button);
    document.documentElement.appendChild(wrapper);

    console.log(`[UGC Growth ${VERSION}] Bouton Instagram chargé.`);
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
    clearTimeout(window.__ugcGrowthInstagramTimer);
    window.__ugcGrowthInstagramTimer = setTimeout(refresh, 200);
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  });

  window.addEventListener("popstate", refresh);
  window.addEventListener("load", refresh);

  console.log(`[UGC Growth ${VERSION}] Script chargé.`);
  refresh();
})();
