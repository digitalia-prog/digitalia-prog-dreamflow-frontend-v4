
function render(s){
  if(!s)return;
  const messages={
    "…":["Préparation","Veuillez patienter."],
    REC:["Capture en cours",
      "Gardez la vidéo ouverte. Ne cliquez pas à nouveau."],
    PREP:["Transfert en cours",
      "Votre vidéo est transférée vers UGC Growth."],
    OK:["Vidéo reçue",
      "Consultez UGC Growth et gardez sa page ouverte pendant le traitement."],
    ERR:["Capture interrompue",s.title]
  };
  const v=messages[s.text];
  if(!v)return;
  document.getElementById("title").textContent=v[0];
  document.getElementById("message").textContent=v[1];
  document.getElementById("loader").hidden=
    ["OK","ERR"].includes(s.text);
}
chrome.storage.session.get("ugcDisplayStatus")
.then(v=>render(v.ugcDisplayStatus));

chrome.storage.onChanged.addListener((c,area)=>{
  if(area==="session" && c.ugcDisplayStatus)
    render(c.ugcDisplayStatus.newValue);
});
