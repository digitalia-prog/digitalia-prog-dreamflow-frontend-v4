// UGC_DIRECT_CAPTURE_V2 — production origin, explicit toolbar gesture.
const PAGE='capture-offscreen.html', KEY='ugcDirectSessionV2', APP='https://www.ugcgrowth.io', APP_ORIGINS=new Set([APP,'https://ugcgrowth.io']);
let busy=false; const resetting=new Set();
const call=(type,extra={})=>chrome.runtime.sendMessage({target:'ugc-offscreen-v2',type,...extra});
const get=async()=> (await chrome.storage.session.get(KEY))[KEY]||null;
const put=s=>chrome.storage.session.set({[KEY]:s});
const clear=()=>chrome.storage.session.remove(KEY);


let openingStatus = null;
async function badge(text,color,title){
  await chrome.action.setBadgeText({text:""});
  await chrome.action.setTitle({title});

  try {
    await chrome.storage.session.set({
      ugcDisplayStatus: {text,title}
    });

    if((text === "REC" || text === "ERR") && !openingStatus){
      const url = chrome.runtime.getURL("status.html");
      openingStatus = (async()=>{
        const windows = await chrome.windows.getAll({populate:true});
        const existing = windows.find(w => w.tabs?.some(t => t.url === url));
        if(existing?.id != null){
          await chrome.windows.update(existing.id,{focused:true});
        }else{
          await chrome.windows.create({
            url, type:"popup", width:400, height:320, focused:true
          });
        }
      })().catch(e=>console.warn("[UGC Status]",e)).finally(()=>{openingStatus=null;});
    }
    // Avoid a late status popup stealing focus from the destination after transfer.
    if(text==="PREP" && openingStatus)await openingStatus;
  } catch(e){
    console.warn("[UGC Status]",e);
  }
}
function source(url){try{const u=new URL(url);
 if(u.origin==='https://www.youtube.com'){
  const id=u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/shorts\/([A-Za-z0-9_-]{11})\/?$/)?.[1];
  return id && /^[A-Za-z0-9_-]{11}$/.test(id)?u.origin+'/watch?v='+id:null;
 }
 return u.protocol==='https:'&&u.hostname==='www.instagram.com'&&/^\/(reels?|p|tv)\/[A-Za-z0-9_-]+\/?$/.test(u.pathname)?u.origin+u.pathname.replace(/^\/reels\//,'/reel/').replace(/\/$/,''):null;}catch{return null;}}
async function control(id,url,message){
  if (!url.startsWith('https://www.youtube.com/'))
    return chrome.tabs.sendMessage(id,message,{frameId:0});
  const target={tabId:id,frameIds:[0]};
  const stage=message.type==='UGC_DIRECT_INSPECT_V2'?'Préparation':message.type==='UGC_DIRECT_PLAY_V2'?'Lecture':'Suivi';
  try {
    if(message.type==='UGC_DIRECT_INSPECT_V2'){
      await chrome.scripting.executeScript({target,world:'ISOLATED',files:['content-youtube.js']});
    }
    const [frame]=await chrome.scripting.executeScript({
      target, world:'ISOLATED',args:[message],
      func:async m=>{
        if(location.origin!=='https://www.youtube.com'||typeof globalThis.ugcYT012!=='function')
          return {ok:false,error:'Lecteur YouTube déconnecté.'};
        return await globalThis.ugcYT012(m);
      }
    });
    if(!frame?.result)throw Error('Aucune réponse du lecteur.');
    return frame.result;
  }catch(e){throw Error('0.1.12 · '+stage+' · '+String(e.message||e));}
}
async function exists(){return (await chrome.runtime.getContexts({contextTypes:['OFFSCREEN_DOCUMENT'],documentUrls:[chrome.runtime.getURL(PAGE)]})).length>0;}
async function reset(s,reason){const key=s?.token||'no-session';if(resetting.has(key))return;resetting.add(key);try{const current=await get();if(s&&current?.token!==s.token)return;if(!s&&current)return;if(s){await control(s.sourceTab,s.url,{type:'UGC_DIRECT_RELEASE_V2',token:s.token}).catch(()=>{});if(await exists())await call('cancel',{token:s.token}).catch(()=>{});}if(s&&(await get())?.token!==s.token)return;await clear();await badge('ERR','#b91c1c',String(reason).slice(0,160));}finally{resetting.delete(key);}}
function encode(data){const bytes=new TextEncoder().encode(JSON.stringify(data));let v='';for(let i=0;i<bytes.length;i+=8192)v+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(v);}
chrome.action.onClicked.addListener(async tab=>{
 if(busy)return;busy=true;let s;
 try{
  s=await get();
  if(s){const state=await exists()?await call('state').catch(()=>null):null;if(state?.token===s.token&&state.phase!=='idle'){await reset(s,'Capture annulée par vous. Aucun nouvel envoi.');return;}await clear();s=null;}
  if(!Number.isInteger(tab.id))throw Error('Onglet indisponible.');
  await badge('…','#6544ad','UGC Growth · Préparation de votre vidéo');
  const live=await chrome.tabs.get(tab.id);
  if(live.active===false)throw Error('Gardez la vidéo au premier plan.');
  if(!live.url)throw Error('Adresse inaccessible. Vérifiez l’accès de l’extension au site.');
  const url=source(live.url);
  if(!url)throw Error('0.1.12 · Ouvrez une vidéo individuelle sur www.youtube.com/watch, /shorts/ ou Instagram.');
  if((tab.url && source(tab.url)!==url)||(live.pendingUrl && source(live.pendingUrl)!==url))
    throw Error('Navigation en cours. Attendez la fin du chargement.');
  const yt=url.startsWith('https://www.youtube.com/');
  const request={type:'UGC_DIRECT_INSPECT_V2'};
  if(yt)Object.assign(request,{build:'0.1.12',videoId:new URL(url).searchParams.get('v')});
  const meta=await control(tab.id,url,request);
  if(yt && meta?.ok && meta.build!=='0.1.12')throw Error('Version du lecteur incompatible.');
  if(!meta?.ok||source(meta.data?.sourceUrl)!==url)throw Error(meta?.error||'Vidéo non identifiée. Rechargez la page.');
  const checked=await chrome.tabs.get(tab.id);
  if(checked.active===false || source(checked.url)!==url || (checked.pendingUrl && source(checked.pendingUrl)!==url))
    throw Error('Onglet ou vidéo modifié. Capture annulée.');
  if(!await exists())await chrome.offscreen.createDocument({url:PAGE,reasons:['USER_MEDIA','BLOBS'],justification:'Capture explicite de la vidéo Instagram ou YouTube autorisée et transfert local vers UGC Growth.'});
  const streamId=await chrome.tabCapture.getMediaStreamId({targetTabId:tab.id});
  s={token:crypto.randomUUID(),sourceTab:tab.id,url,data:{source:'extension',sourcePlatform:yt?'youtube':'instagram',platform:yt?'youtube':'instagram',...(yt?{title:String(meta.data.title||'').slice(0,300),excerpt:meta.data.seconds>165}:{}),sourceUrl:url,creativeType:'video',advertiserName:String(meta.data.advertiserName||'').slice(0,30),adText:String(meta.data.adText||'').slice(0,8000),capturedAt:new Date().toISOString()},phase:'recording',created:Date.now()};await put(s);
  const started=await call('start',{token:s.token,streamId});if(!started?.ok)throw Error(started?.error||'Capture indisponible.');
  const playing=await control(tab.id,url,{type:'UGC_DIRECT_PLAY_V2',token:s.token,url});if(!playing?.ok)throw Error(playing?.error||'Lecture impossible.');
  // Show the separate status window only after the video has started.
  await badge('REC','#6d28d9','UGC Growth · Préparation de votre vidéo. Veuillez patienter.');
  void watch018(s);
 }catch(e){console.error('[UGC DIRECT]',e);await reset(s,e.message||e);}
 finally{busy=false;}
});
async function watch018(session){
 const token=session.token;
 let prev=0,lastMove=Date.now(),peak=0;
 const read=async()=>{const v=await get();return v?.token===token&&v.phase==='recording'?v:null;};
 try{
  while(await read()){
   let timeout;
   const q=await Promise.race([
    control(session.sourceTab,session.url,{type:'UGC_STATUS_018',token}),
    new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('Le lecteur ne répond plus.')),3000);})
   ]).finally(()=>clearTimeout(timeout));
   if(!q?.ok||q.token!==token||source(q.url)!==session.url)throw Error(q?.error||'Actualisez la page avant la capture.');
   const d=q.duration,x=q.time;
   if(!Number.isFinite(d)||d<1||d>170||!Number.isFinite(x))throw Error('Durée vidéo invalide.');
   if(x>prev+0.01)lastMove=Date.now();
   peak=Math.max(peak,x);
   const end=q.done||x>=d-0.12||(prev>d-0.9&&x<prev-0.5&&x<1);
   const current=await read();if(!current)return;
   if(end){
    const tab=await chrome.tabs.get(current.sourceTab);
    if(source(tab.url)!==current.url||(tab.pendingUrl&&source(tab.pendingUrl)!==current.url))throw Error('Reel changé.');
    const active=await read();if(!active)return;
    active.phase='stopping';await put(active);
    const result=await call('stop',{token});
    if(!result?.ok)throw Error(result?.error||'Arrêt impossible.');
    return;
   }
   if(Date.now()-lastMove>9000)throw Error('Lecture bloquée à '+Math.floor(peak)+' s.');
   await chrome.action.setTitle({title:'UGC Growth · '+Math.floor(x)+' / '+Math.ceil(d)+' s. Veuillez patienter.'});
   prev=x;
   await new Promise(resolve=>setTimeout(resolve,300));
  }
 }catch(e){
  const active=await get();
  if(active?.token===token&&['recording','stopping'].includes(active.phase))await reset(active,'0.1.12 — '+String(e.message||e));
 }
}
async function handle(m,sender){
 const s=await get();if(!s||m.token!==s.token)throw Error('Session de capture absente.');
 const off=sender.id===chrome.runtime.id&&sender.url===chrome.runtime.getURL(PAGE)&&!sender.tab;
 // UGC 017: Instagram may change the URL inside the same document.
 let fromSource=false;
 if(m.type==='ended'||m.type==='abort'){
  const sameFrame=sender.id===chrome.runtime.id&&sender.frameId===0&&sender.tab?.id===s.sourceTab;
  const origin=sender.origin||new URL(sender.url||'about:blank').origin;
  if(!sameFrame||origin!==new URL(s.url).origin)throw Error('Émetteur Instagram invalide.');
  const tab=await chrome.tabs.get(s.sourceTab).catch(()=>null);
  const live=source(tab?.url);
  const current=await get();
  if(current?.token!==s.token)throw Error('Session remplacée.');
  if(current.phase!==s.phase){
    if(m.type==='ended'&&['stopping','transfer'].includes(current.phase))return {ok:true};
    throw Error('Phase modifiée : '+current.phase);
  }
  if(!live||live!==source(s.url)||(tab.pendingUrl&&source(tab.pendingUrl)!==live)){
    if(s.phase==='recording')await reset(s,'Reel différent ou onglet inaccessible. Capture annulée.');
    throw Error('Reel différent ou onglet inaccessible.');
  }
  fromSource=true;
 }
 let fromDest=false;try{const u=new URL(sender.url);fromDest=sender.id===chrome.runtime.id&&sender.frameId===0&&sender.tab?.id===s.destTab&&APP_ORIGINS.has(u.origin)&&u.pathname==='/dashboard/import-ad'&&u.searchParams.get('directCapture')===s.token;}catch{}
 if(m.type==='ended'&&fromSource&&s.phase==='stopping')return {ok:true};
 if(m.type==='ended'&&fromSource&&s.phase==='recording'){
  s.phase='stopping';await put(s);
  try{const stopped=await call('stop',{token:s.token});if(!stopped?.ok)throw Error(stopped?.error||'Arrêt impossible.');return {ok:true};}
  catch(e){await reset(s,e.message||e);return {ok:false,error:String(e.message||e)};}
 }
 if(m.type==='abort'&&fromSource&&(s.phase==='recording'||s.phase==='stopping')){await reset(s,m.error||'Vidéo interrompue.');return {ok:true};}
 if(m.type==='failed'&&off){await reset(s,m.error||'Capture interrompue.');return {ok:true};}
 if(m.type==='finished'&&off&&s.phase==='stopping'){
  if(!Number.isInteger(m.size)||m.size<1||m.size>90*1024*1024)throw Error('Taille invalide.');
  await control(s.sourceTab,s.url,{type:'UGC_DIRECT_RELEASE_V2',token:s.token}).catch(()=>{});
  s.phase='transfer';s.size=m.size;await put(s);
  const params=new URLSearchParams({source:'extension',platform:s.data.platform,payload:encode(s.data),directCapture:s.token});
  // Keep the destination in the original browser window, never in the status popup.
  const sourceTab=await chrome.tabs.get(s.sourceTab);
  const tab=await chrome.tabs.create({windowId:sourceTab.windowId,url:APP+'/dashboard/import-ad?'+params.toString(),active:true});s.destTab=tab.id;await put(s);
  await badge('PREP','#6d28d9','UGC Growth · Transfert de votre vidéo. Veuillez patienter.');
  await chrome.windows.update(sourceTab.windowId,{focused:true}).catch(()=>{});return {ok:true};
 }
 if(m.type==='info'&&fromDest&&s.phase==='transfer')return {ok:true,size:s.size};
 if(m.type==='chunk'&&fromDest&&s.phase==='transfer'){
  if(!Number.isInteger(m.offset)||m.offset<0||m.offset>=s.size||m.offset%(256*1024)!==0)throw Error('Fragment invalide.');
  return await call('chunk',{token:s.token,offset:m.offset});
 }
 if(m.type==='received'&&fromDest&&s.phase==='transfer'){await call('release',{token:s.token});await clear();await badge('OK','#15803d','Vidéo reçue par UGC Growth. Gardez la page d’analyse ouverte.');return {ok:true};}
 if(m.type==='transfer-error'&&fromDest){await reset(s,m.error||'Transfert local impossible.');return {ok:true};}
 throw Error('Message refusé : '+String(m.type).slice(0,20)+' / '+s.phase);
}
chrome.runtime.onMessage.addListener((m,sender,reply)=>{if(m?.target!=='ugc-background-v2')return;handle(m,sender).then(reply,e=>reply({ok:false,error:String(e.message||e)}));return true;});
chrome.tabs.onUpdated.addListener(async(id,change)=>{if(!change.url)return;const s=await get();if(s?.phase==='recording'&&id===s.sourceTab&&source(change.url)!==s.url)await reset(s,'Publication changée : capture annulée.');});
chrome.tabs.onRemoved.addListener(async id=>{const s=await get();if(s&&((s.phase==='recording'&&id===s.sourceTab)||id===s.destTab))await reset(s,'Onglet fermé : capture annulée.');});
