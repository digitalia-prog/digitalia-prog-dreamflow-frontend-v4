// UGC_DIRECT_CAPTURE_V2 — capture technique validée par le pilote, sans téléchargement.
let phase='idle',token=null,stream=null,recorder=null,context=null,timer=null,expiry=null,discard=false,blob=null,failureReason='';
const MAX=90*1024*1024, CHUNK=256*1024;
const notify=(type,extra={})=>chrome.runtime.sendMessage({target:'ugc-background-v2',type,token,...extra});
async function cleanMedia(){clearTimeout(timer);timer=null;const old=stream;stream=null;old?.getTracks().forEach(t=>t.stop());const c=context;context=null;if(c)await c.close().catch(()=>{});recorder=null;}
async function release(){clearTimeout(expiry);expiry=null;blob=null;await cleanMedia();phase='idle';token=null;}
function stop(cancel=false,reason='Capture annulée.'){if(cancel){if(!discard)failureReason=reason;discard=true;}if(recorder&&recorder.state!=='inactive')recorder.stop();}
async function start(m){
 if(phase!=='idle')throw Error('Capture déjà active.');phase='starting';token=m.token;discard=false;failureReason='';
 try{
  const mandatory={chromeMediaSource:'tab',chromeMediaSourceId:m.streamId};stream=await navigator.mediaDevices.getUserMedia({audio:{mandatory},video:{mandatory}});
  if(!stream.getAudioTracks().length||!stream.getVideoTracks().length)throw Error('Piste audio ou vidéo absente.');
  context=new AudioContext();context.createMediaStreamSource(stream).connect(context.destination);await context.resume();
  const mimeType=['video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));if(!mimeType)throw Error('WebM indisponible.');
  recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:1800000,audioBitsPerSecond:128000});const chunks=[];let size=0;
  recorder.ondataavailable=e=>{if(discard||!e.data.size)return;size+=e.data.size;if(size>MAX){stop(true,'Capture trop volumineuse.');return;}chunks.push(e.data);};recorder.onerror=e=>stop(true,'Erreur MediaRecorder : '+(e.error?.name||'inconnue'));
  recorder.onstop=async()=>{phase='finishing';await cleanMedia();try{
   if(discard||!size){await notify('failed',{error:discard?failureReason:'Enregistreur sans données.'});await release();return;}
   blob=new Blob(chunks,{type:'video/webm'});phase='transfer';expiry=setTimeout(async()=>{await notify('failed',{error:'Transfert expiré. Reconnectez-vous et recommencez.'}).catch(()=>{});await release();},180000);
   const r=await notify('finished',{size:blob.size});if(!r?.ok)throw Error(r?.error||'Transfert impossible.');
  }catch(e){await notify('failed',{error:String(e.message||e)}).catch(()=>{});await release();}};
  stream.getTracks().forEach(t=>t.addEventListener('ended',()=>{if(phase==='recording')stop(true,'Piste audio ou vidéo interrompue par Chrome.');},{once:true}));
  recorder.start(1000);phase='recording';timer=setTimeout(()=>stop(true,'Fin du Reel non détectée après 180 secondes.'),180000);return {ok:true};
 }catch(e){await release();throw e;}
}
async function receive(m){if(m.type==='state')return {phase,token};if(m.type==='start')return start(m);if(m.token!==token)throw Error('Session invalide.');
 if(m.type==='stop'){if(phase!=='recording')throw Error('Capture inactive.');stop();return {ok:true};}
 if(m.type==='cancel'){if(phase==='recording'){stop(true);}else if(phase==='transfer'){await release();}return {ok:true};}
 if(m.type==='release'){await release();return {ok:true};}
 if(m.type==='chunk'&&phase==='transfer'&&blob){if(!Number.isInteger(m.offset)||m.offset<0||m.offset>=blob.size)throw Error('Offset invalide.');const bytes=new Uint8Array(await blob.slice(m.offset,m.offset+CHUNK).arrayBuffer());let str='';for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));return {ok:true,data:btoa(str)};}
 throw Error('Commande invalide.');}
chrome.runtime.onMessage.addListener((m,sender,reply)=>{if(m?.target!=='ugc-offscreen-v2'||sender.id!==chrome.runtime.id||sender.tab)return;receive(m).then(reply,e=>reply({ok:false,error:String(e.message||e)}));return true;});
