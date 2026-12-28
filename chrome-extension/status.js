const english = !navigator.language.toLowerCase().startsWith("fr");
function render(s){
  if(!s)return;
  const messages=english ? {
    "…":["Preparing your video","Please wait."],
    REC:["Capturing your video","Keep the video tab open. Do not click again."],
    PREP:["Transferring your video","Keep both tabs open while UGC Growth receives the video."],
    OK:["Video received","Continue in the UGC Growth tab. Keep it open until the analysis finishes."],
    ERR:["Capture interrupted",s.title]
  } : {
    "…":["Préparation de votre vidéo","Veuillez patienter."],
    REC:["Capture en cours","Gardez la vidéo ouverte. Ne cliquez pas à nouveau."],
    PREP:["Transfert en cours","Gardez les onglets ouverts pendant le transfert vers UGC Growth."],
    OK:["Vidéo reçue","Consultez l’onglet UGC Growth et gardez-le ouvert jusqu’à la fin de l’analyse."],
    ERR:["Capture interrompue",s.title]
  };
  const v=messages[s.text];
  if(!v)return;
  document.getElementById("title").textContent=v[0];
  document.getElementById("message").textContent=v[1];
  document.getElementById("loader").hidden=["OK","ERR"].includes(s.text);
}
chrome.storage.session.get("ugcDisplayStatus").then(v=>render(v.ugcDisplayStatus));
chrome.storage.onChanged.addListener((c,area)=>{
  if(area==="session" && c.ugcDisplayStatus) render(c.ugcDisplayStatus.newValue);
});
