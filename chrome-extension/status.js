const english = !navigator.language.toLowerCase().startsWith("fr");
document.documentElement.lang=english?"en":"fr";
function render(s){
  if(!s)return;
  const messages=english ? {
    "…":["Preparing your video","Please wait."],
    REC:["UGC Growth is preparing your video","Please wait. Keep the video tab open — analysis starts automatically after transfer."],
    PREP:["Transferring your video","Please wait. Keep both tabs open — UGC Growth will open the analysis page."],
    OK:["Video received","Continue in the UGC Growth tab. Keep it open until the analysis finishes."],
    ERR:["Capture interrupted",s.title]
  } : {
    "…":["Préparation de votre vidéo","Veuillez patienter."],
    REC:["UGC Growth prépare votre vidéo","Veuillez patienter. Laissez cette vidéo ouverte : l’analyse démarrera automatiquement après le transfert."],
    PREP:["Transfert de votre vidéo","Veuillez patienter. Gardez les onglets ouverts : UGC Growth ouvrira la page d’analyse."],
    OK:["Vidéo reçue","Consultez l’onglet UGC Growth et gardez-le ouvert jusqu’à la fin de l’analyse."],
    ERR:["Capture interrompue",s.title]
  };
  const v=messages[s.text];
  if(!v)return;
  document.getElementById("title").textContent=v[0];
  document.getElementById("message").textContent=v[1];
  document.getElementById("loader").hidden=["OK","ERR"].includes(s.text);
  document.getElementById("status").setAttribute("aria-busy",String(!["OK","ERR"].includes(s.text)));
}
chrome.storage.session.get("ugcDisplayStatus").then(v=>render(v.ugcDisplayStatus));
chrome.storage.onChanged.addListener((c,area)=>{
  if(area==="session" && c.ugcDisplayStatus) render(c.ugcDisplayStatus.newValue);
});
