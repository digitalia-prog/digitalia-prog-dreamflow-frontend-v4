// UGC_DIRECT_CAPTURE_V2 — localhost only, explicit toolbar gesture.
const PAGE='capture-offscreen.html', KEY='ugcDirectSessionV2', APP='http://localhost:3000';
let busy=false;
const call=(type,extra={})=>chrome.runtime.sendMessage({target:'ugc-offscreen-v2',type,...extra});
const get=async()=> (await chrome.storage.session.get(KEY))[KEY]||null;
const put=s=>chrome.storage.session.set({[KEY]:s});
const clear=()=>chrome.storage.session.remove(KEY);
async function badge(text,color,title){await chrome.action.setBadgeBackgroundColor({color});await chrome.action.setBadgeText({text});await chrome.action.setTitle({title});}
function source(url){try{const u=new URL(url);return u.protocol==='https:'&&u.hostname==='www.instagram.com'&&/^\/(reels?|p|tv)\/[A-Za-z0-9_-]+\/?$/.test(u.pathname)?u.origin+u.pathname.replace(/\/$/,''):null;}catch{return null;}}
async function exists(){return (await chrome.runtime.getContexts({contextTypes:['OFFSCREEN_DOCUMENT'],documentUrls:[chrome.runtime.getURL(PAGE)]})).length>0;}
async function reset(s,reason){const current=await get();if(s&&current?.token!==s.token)return;if(!s&&current)return;if(s){await chrome.tabs.sendMessage(s.sourceTab,{type:'UGC_DIRECT_RELEASE_V2',token:s.token}).catch(()=>{});if(await exists())await call('cancel',{token:s.token}).catch(()=>{});}if(s&&(await get())?.token!==s.token)return;await clear();await badge('ERR','#b91c1c',String(reason).slice(0,160));}
function encode(data){const bytes=new TextEncoder().encode(JSON.stringify(data));let v='';for(let i=0;i<bytes.length;i+=8192)v+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(v);}
chrome.action.onClicked.addListener(async tab=>{
 if(busy)return;busy=true;let s;
 try{
  s=await get();
  if(s){const state=await exists()?await call('state').catch(()=>null):null;if(state?.token===s.token&&state.phase!=='idle'){await reset(s,'Capture annulée par vous. Aucun nouvel envoi.');return;}await clear();s=null;}
  const url=source(tab.url);if(!url||!Number.isInteger(tab.id))throw Error('Ouvrez une vidéo Instagram individuelle autorisée.');
  const meta=await chrome.tabs.sendMessage(tab.id,{type:'UGC_DIRECT_INSPECT_V2'});
  if(!meta?.ok||source(meta.data?.sourceUrl)!==url)throw Error(meta?.error||'Vidéo non identifiée. Rechargez Instagram.');
  if(!await exists())await chrome.offscreen.createDocument({url:PAGE,reasons:['USER_MEDIA','BLOBS'],justification:'Capture explicite de la vidéo Instagram autorisée et transfert local vers UGC Growth.'});
  const streamId=await chrome.tabCapture.getMediaStreamId({targetTabId:tab.id});
  s={token:crypto.randomUUID(),sourceTab:tab.id,url,data:{source:'extension',sourcePlatform:'instagram',platform:'instagram',sourceUrl:url,creativeType:'video',advertiserName:String(meta.data.advertiserName||'').slice(0,30),adText:String(meta.data.adText||'').slice(0,8000),capturedAt:new Date().toISOString()},phase:'recording',created:Date.now()};await put(s);
  const started=await call('start',{token:s.token,streamId});if(!started?.ok)throw Error(started?.error||'Capture indisponible.');
  await badge('REC','#dc2626','Capture autorisée en cours. Cliquer pour annuler. Ne changez pas de publication.');
  const playing=await chrome.tabs.sendMessage(tab.id,{type:'UGC_DIRECT_PLAY_V2',token:s.token,url});if(!playing?.ok)throw Error(playing?.error||'Lecture impossible.');
 }catch(e){console.error('[UGC DIRECT]',e);await reset(s,e.message||e);}
 finally{busy=false;}
});
async function handle(m,sender){
 const s=await get();if(!s||m.token!==s.token)throw Error('Session de capture absente.');
 const off=sender.id===chrome.runtime.id&&sender.url===chrome.runtime.getURL(PAGE)&&!sender.tab;
 const fromSource=sender.id===chrome.runtime.id&&sender.frameId===0&&sender.tab?.id===s.sourceTab&&source(sender.url)===s.url;
 let fromDest=false;try{const u=new URL(sender.url);fromDest=sender.id===chrome.runtime.id&&sender.frameId===0&&sender.tab?.id===s.destTab&&u.origin===APP&&u.pathname==='/dashboard/import-ad'&&u.searchParams.get('directCapture')===s.token;}catch{}
 if(m.type==='ended'&&fromSource&&s.phase==='recording'){await call('stop',{token:s.token});return {ok:true};}
 if(m.type==='abort'&&fromSource&&s.phase==='recording'){await reset(s,m.error||'Vidéo interrompue.');return {ok:true};}
 if(m.type==='failed'&&off){await reset(s,m.error||'Capture interrompue.');return {ok:true};}
 if(m.type==='finished'&&off&&s.phase==='recording'){
  if(!Number.isInteger(m.size)||m.size<1||m.size>90*1024*1024)throw Error('Taille invalide.');
  await chrome.tabs.sendMessage(s.sourceTab,{type:'UGC_DIRECT_RELEASE_V2',token:s.token}).catch(()=>{});
  s.phase='transfer';s.size=m.size;await put(s);
  const params=new URLSearchParams({source:'extension',platform:'instagram',payload:encode(s.data),directCapture:s.token});
  const tab=await chrome.tabs.create({url:APP+'/dashboard/import-ad?'+params.toString(),active:true});s.destTab=tab.id;await put(s);
  await badge('PREP','#6d28d9','Transfert local puis vérification audio.');return {ok:true};
 }
 if(m.type==='info'&&fromDest&&s.phase==='transfer')return {ok:true,size:s.size};
 if(m.type==='chunk'&&fromDest&&s.phase==='transfer'){
  if(!Number.isInteger(m.offset)||m.offset<0||m.offset>=s.size||m.offset%(256*1024)!==0)throw Error('Fragment invalide.');
  return await call('chunk',{token:s.token,offset:m.offset});
 }
 if(m.type==='received'&&fromDest&&s.phase==='transfer'){await call('release',{token:s.token});await clear();await badge('OK','#15803d','Capture transmise localement. Vérifiez le rapport UGC Growth.');return {ok:true};}
 if(m.type==='transfer-error'&&fromDest){await reset(s,m.error||'Transfert local impossible.');return {ok:true};}
 throw Error('Message non autorisé.');
}
chrome.runtime.onMessage.addListener((m,sender,reply)=>{if(m?.target!=='ugc-background-v2')return;handle(m,sender).then(reply,e=>reply({ok:false,error:String(e.message||e)}));return true;});
chrome.tabs.onUpdated.addListener(async(id,change)=>{if(!change.url)return;const s=await get();if(s?.phase==='recording'&&id===s.sourceTab&&source(change.url)!==s.url)await reset(s,'Publication changée : capture annulée.');});
chrome.tabs.onRemoved.addListener(async id=>{const s=await get();if(s&&((s.phase==='recording'&&id===s.sourceTab)||id===s.destTab))await reset(s,'Onglet fermé : capture annulée.');});
