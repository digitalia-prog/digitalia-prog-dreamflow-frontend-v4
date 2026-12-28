import type { AnalysisResult } from "./AnalysisResults";

const clock=(s:number)=>[Math.floor(s/60),Math.floor(s%60)].map(n=>String(n).padStart(2,"0")).join(":");
const clean=(s?:string)=>typeof s==="string"?s.replace(/\s+/g," ").trim():"";
const valid=(s:unknown):s is number=>typeof s==="number"&&Number.isFinite(s)&&s>=0;
const money=/(?:\d[\d .,]*\s*(?:€|euros?\b|dollars?\b|\$)|[$€]\s*\d)/i;
const outcome=/gagn|génér|vendu|chiffre d.affaires|réalis|revenu|encaiss|bénéfice|résultat|en \d+ (?:jours?|semaines?|mois|heures?)|profit/i;
const free=/gratuit|sans frais|commission|sans payer/i;
const guarantee=/garanti|rembours|assuré(?:e)?\b|(?:\d+\s*%)/i;
const norm=(s?:string)=>clean(s).toLowerCase().replace(/[’]/g,"'").replace(/[‑–]/g,"-").replace(/[.,!?;:«»"]/g," ").replace(/\s+/g," ").trim();
const doubtful=/\b(?:chad\s*[gj]pt|chat\s*jpt|tchatjpt|votre zouk|la grina|serre[- ]toi de (?:son|ton|mon|cet) argent)\b|\b([\p{L}’'-]+\s+[\p{L}’'-]+\s+[\p{L}’'-]+)\b(?:\s+[\p{L}’'-]+){0,3}\s+\1\b|\[(?:inaudible|incompréhensible|musique)\]/iu;
const gross=/\b(?:putain|pute|merde|conne?s?|cons?|connards?|bordel|encul[ée]s?|salopes?|bâtards?)\b/i;
const negative=/aucun|absen[ct]|non (?:confirm|identifi|détect|vérifi)|inconnu|implicite|indétermin|unknown|none|\bpas de\b/i;
const ctaTopic=/\bcta\b|appel (?:à|a) l.action|call.to.action|invitation à agir|abonn|cliqu|bouton|lien en bio|action demandée|passage à l.action|incitation à/i;
const cutTopic=/\b(?:pics?|coupes?|transitions?)\b|alterne entre|rythme (?:rapide|lent|dynamique|soutenu)/i;
const dialogue=/\b(?:chatgpt|claude|siri|désabonn\w*|desabonn\w*|je lui|il me|elle me|tu me|il dit|elle dit|ne|pas|jamais)\b|\bn'/i;
function invitation(t:string){
 const x=norm(t);
 if(dialogue.test(x)||doubtful.test(x))return false;
 return /^(?:(?:alors|maintenant|et|donc) )?(?:abonne(?:-toi|z-vous| toi|z vous)|(?:cliquez?|appuie|appuyez) (?:ici|sur (?:le|ce|notre) (?:lien|bouton))|(?:achetez|achète|commandez?|réservez?|inscrivez-vous|inscris-toi|téléchargez?) (?:maintenant|ici|sur|via|en ligne|avec|mon|notre|votre|ta|ton|le|la|ce|cette))(?: |$)/i.test(x);
}
function getCTA(r:AnalysisResult){
 const c=r.ctaAnalysis,d=r.diagnosticV15;
 if(c?.status!=="explicit"||!invitation(clean(c.text))||negative.test(c.explanation||"")||negative.test([d?.ctaType,d?.ctaEvidence].join(" ")))return;
 const target=norm(c.text);
 const match=(s:string)=>norm(s).includes(target)&&invitation(s);
 if(c.evidenceSource==="audio"){
   const segs=r.transcriptSegments||[];
   const i=segs.findIndex(s=>valid(s.start)&&(!c.timecode||clock(s.start)===c.timecode)&&match(s.text));
   if(i<0)return;
   const prev=segs[i-1];
   if(prev&&segs[i].start-prev.end<2&&/(?:dit|répond|demande|chatgpt|claude|siri)\s*$/i.test(norm(prev.text)))return;
   return {text:clean(segs[i].text),at:clock(segs[i].start),src:"audio" as const};
 }
 if(c.evidenceSource==="visual"&&r.visualAnalysisAvailable){
   const f=r.visualTimeline?.find(f=>f.evidence==="observed"&&valid(f.timestampSeconds)&&(!c.timecode||clock(f.timestampSeconds)===c.timecode)&&norm(f.observation).includes(target)&&!negative.test(f.observation));
   if(f&&r.onScreenText?.some(match))return {text:clean(c.text),at:clock(f.timestampSeconds),src:"visual" as const};
 }
}
const offer=/\b(?:notre offre|nos offres|profitez|bénéficiez|accompagnement|formation|essai gratuit|inscription gratuite|commission|code promo|offre spéciale|nous proposons|je vous propose|on vous propose)\b/i;
export function agency(r:AnalysisResult){
 const v=r.videoIntelligenceV16;
 const duration=[v?.durationSeconds,r.durationSeconds].find(x=>valid(x)&&x>0);
 const inside=(x:unknown):x is number=>valid(x)&&(!duration||x<=duration);
 const samples=new Map<number,number>();
 for(const p of v?.samples||[])if(inside(p?.second)&&valid(p.changePercent)&&p.changePercent<=100)samples.set(p.second,p.changePercent);
 const points=[...samples.entries()].sort((a,b)=>a[0]-b[0]);
 const peak=points.reduce<[number,number]|null>((a,b)=>!a||b[1]>a[1]?b:a,null);
 const mean=points.reduce((s,p)=>s+p[1],0)/(points.length||1);
 const unit=(v?.samplingHz===1||(!v?.samplingHz&&points.length>=3&&points.slice(1).every(([t],i)=>t-points[i][0]===1)))?" à 1 Hz":"";
 const standout=peak&&points.length>=5&&peak[1]>=5&&peak[1]>=3*mean;
 const pct=(n:number)=>n.toFixed(1).replace(".",",")+" %";
 const rhythm=peak?points.length+" mesures"+unit+". Variation moyenne des pixels de "+pct(mean)+", maximum de "+pct(peak[1])+" à "+clock(peak[0])+". "+(standout?"Écart à examiner sur les images voisines. ":"")+"Ces mesures seules ne déterminent ni les coupes ni le rythme du montage.":"Variation visuelle indisponible.";
 const speech=(r.transcriptSegments||[]).filter(s=>inside(s?.start)&&clean(s.text)).sort((a,b)=>a.start-b.start);
 const frames=(r.visualAnalysisAvailable?r.visualTimeline||[]:[]).filter(f=>f?.evidence==="observed"&&inside(f.timestampSeconds)).sort((a,b)=>a.timestampSeconds-b.timestampSeconds);
 const notes:string[]=[], claims:string[]=[], insights:string[]=[],tests:string[]=[], weaknesses:string[]=[];
 const fixes:NonNullable<AnalysisResult["priorityFixes"]>=[];
 const pair=(fact:string,test:string)=>{if(insights.length<3){insights.push(fact);tests.push(test)}};
 const suspect=(s:string)=>doubtful.test(clean(s));
 const uncertain=speech.filter(x=>suspect(x.text));
 const vulgar=speech.filter(x=>gross.test(x.text));
 const times=(xs:typeof speech)=>xs.map(x=>clock(x.start)).join(", ");
 if(uncertain.length||suspect(r.transcript||""))notes.push("Passage douteux · "+(times(uncertain)||"sans repère")+". Réécouter avant de citer. Le texte brut est conservé.");
 if(vulgar.length||gross.test(clean(r.transcript)))notes.push("Sécurité de marque · langage grossier possible vers "+(times(vulgar)||"un passage non horodaté")+". Vérifier avant réutilisation.");
 const first=speech[0];
 const opening=!!first&&first.start<3;
 const chunks:typeof speech=[];
 if(opening)for(const s of speech.slice(0,6)){
   const last=chunks[chunks.length-1];
   if(s.start>=15||last&&(s.start-last.end>1.5||/[.!?…](?:\s|$)/.test(last.text)))break;
   if(last&&s.start>=3&&last.end<=s.start&&!/(?:^|\s)(?:pour|de|à|sans|avec|dans|parce que|to|for|in)\s*$/i.test(last.text))break;
   chunks.push(s);
 }
 const sentence=chunks.map(x=>clean(x.text)).join(" ").split(/(?<=[.!?…])\s+/)[0]||"";
 const complete=/[.!?]$/.test(sentence);
 const usable=sentence.length<=300&&opening&&!!sentence&&!suspect(sentence)&&!chunks.some(x=>suspect(x.text));
 const bridge=chunks.find((x,i)=>i>0&&x.start>=3&&chunks[i-1].end<=x.start&&x.start<10&&/(?:^|\s)(?:pour|de|à|sans|avec|dans|parce que|to|for|in)\s*$/i.test(chunks[i-1].text));
 const initial=frames.find(f=>f.timestampSeconds<3&&/menu|option|interface/i.test(f.observation)&&/['«"“]/.test(f.observation));
 const option=initial?.observation.match(/['«"“]((?:ajouter|créer|ouvrir|importer|installer|configurer|activer|choisir|sélectionner) [^'»"”]{2,65})['»"”]/i)?.[1];
 const menuText=initial?.observation.match(/['«"“]([^'»"”]{2,65})['»"”]/)?.[1];
 const instruction=frames.find(f=>/texte à l.écran|instruction/i.test(f.observation)&&/(?:cliquer|cliquez|coller|ajouter|copier|appuyer)/i.test(f.observation));
 const task=initial?.observation.match(/['«"“]((?:ajouter|créer|ouvrir|importer|installer|configurer|activer) [^'»"”]{2,65})['»"”]/gi)?.map(t=>t.slice(1,-1)).find(t=>frames.some(f=>f!==initial&&norm(f.observation).includes(norm(t))))||option;
 const tutorial=!!(initial&&task&&instruction);
 const unclearVoice=opening&&!complete&&(!/[.!?]/.test(first.text)&&first.end>3&&first.text.split(/\s+/).length>=8&&(/\b(\w{5,})\b(?:\s+\w+){0,3}\s+\1\b/i.test(first.text)||tutorial));
 const nameMismatch=speech.some(s=>/\bcloud\b/i.test(s.text))&&frames.some(f=>/\bclaude\b/i.test(f.observation));
 if(nameMismatch)notes.push("Nom à réécouter · la voix est transcrite « cloud » et une observation visuelle indique « Claude ». Le verbatim reste inchangé.");
 if(unclearVoice)notes.push("Passage douteux dès l’ouverture · consignes successives sans ponctuation fiable. Vérifier la première phrase à l’oreille.");
 const prompt=speech.find(s=>/\b(?:commenter|commentez|commente|écris|écrivez)\s+[\p{L}\d_-]{2,}/iu.test(s.text)&&/\b(?:lien|recevoir|obtenir|envoi|envoie)\b/i.test(s.text)&&!dialogue.test(norm(s.text))&&!suspect(s.text));
 const keyword=prompt?.text.match(/\b(?:commenter|commentez|commente|écris|écrivez)\s+([\p{L}\d_-]{2,})/iu)?.[1];
 const likely=prompt&&keyword&&frames.some(f=>norm(f.observation).includes(norm(keyword)))?"Invitation probable à commenter « "+keyword+" » pour obtenir un lien. Réécouter le segment "+clock(prompt.start)+"–"+clock(prompt.end)+" avant confirmation.":"";
 const numberClaim=/(?:plus de|jusqu’à|au moins)\s+(?:mille|\d[\d .,]*)(?:\s+)(?:applications?|applis?|intégrations?|outils?|services?)\b/i;
 const numberIndex=speech.findIndex((s,i)=>numberClaim.test(s.text)||(/(?:plus de|au moins|jusqu’à)\s+(?:mille|\d[\d .,]*)\s*$/i.test(s.text)&&speech[i+1]&&Math.abs(speech[i+1].start-s.end)<1.5&&numberClaim.test(s.text+" "+speech[i+1].text)));
 const startClaim=speech[numberIndex];
 const endClaim=startClaim&&(numberClaim.test(startClaim.text)?startClaim:speech[numberIndex+1]);
 const qty=startClaim&&endClaim&&!suspect(startClaim.text)&&!suspect(endClaim.text)?(startClaim.text+" "+endClaim.text).match(numberClaim)?.[0]:undefined;
 const exampleFrame=frames.find(f=>/gmail|instagram|youtube|outlook|slack|notion/i.test(f.observation)&&/icône|menu|applications/i.test(f.observation));
 if(tutorial&&initial&&instruction){
   const evidence="Image "+clock(initial.timestampSeconds)+" — « "+task+" ». Consigne à "+clock(instruction.timestampSeconds)+" — "+instruction.observation;
   const diagnosis="La vidéo ouvre sur les réglages. Le résultat attendu reste à expliciter dès l’entrée.";
   const action="Tester une ouverture de 1 s montrant une action réalisée après la connexion, puis reprendre les étapes du tutoriel.";
   const test="A commence dans le menu. B commence par le résultat de la manipulation. À 3 s, demander ce que le tutoriel permet de faire.";
   pair(evidence,test);
   weaknesses.push("Le menu seul ne précise pas ce que la connexion permet de réaliser.");
   fixes.push({priority:1,diagnosis,evidence,action,test});
 }
 if(qty){
   const ref="Paroles "+clock(startClaim.start)+"–"+clock(endClaim.end)+" — « "+qty+" »";
   claims.push(ref+". Vérifier le nombre d’intégrations, la date et les conditions d’accès. Les icônes affichées ne suffisent pas à confirmer ce total.");
   pair(ref+". La compatibilité annoncée reste à documenter.","Après vérification, comparer le nombre seul à la même annonce illustrée par trois intégrations pertinentes. Mesurer le rappel des usages.");
 }
 if(tutorial&&exampleFrame&&instruction&&exampleFrame.timestampSeconds>instruction.timestampSeconds){
   pair("À "+clock(exampleFrame.timestampSeconds)+", "+exampleFrame.observation+" Cette image ne démontre pas à elle seule une opération réussie.","Garder la même ouverture. À "+clock(exampleFrame.timestampSeconds)+", comparer les icônes à l’écran à une tâche exécutée en direct. Mesurer la capacité à reproduire la manipulation.");
 }
 // Keep the subject question when a short reaction introduces it.
 const opener=clean(first?.text).match(/^([^?!.]{1,70}\?)\s+([^?!.]{12,170}\?)/u);
 const lead=usable&&!tutorial&&!unclearVoice&&opener&&first.end<=8&&
   /(?:c.est quoi|dinguerie|sérieux|tu savais|tu sais|vous savez|tu as vu|t.as vu|devine|attends|incroyable|quoi\s*\?)/i.test(opener[1])&&
   norm(opener[2]).split(" ").length>=4&&!suspect(opener[2])?opener:null;
 const at=(s:typeof first)=>clock(s.start)+"–"+clock(s.end);
 const attributed=speech.filter(x=>!suspect(x.text)&&!clean(x.text).endsWith("?")&&
   /(?:[\p{Lu}][\p{L}\d.-]+(?:\s+[\p{Lu}][\p{L}\d.-]+){0,3}\s+(?:qui\s+)?(?:l['’]a (?:dit|annoncé|confirmé)|a (?:dit|annoncé|confirmé|publié|déclaré))|(?:[Ss]elon|[Dd]['’]après)\s+[\p{Lu}][\p{L}\d.-]+)/u.test(x.text));
 const cited=new Set<string>();
 for(const x of attributed){
   if(cited.has(norm(x.text)))continue;
   cited.add(norm(x.text));
   claims.push("Source citée dans le dialogue · "+at(x)+" — « "+clean(x.text)+" ». Retrouver la publication d’origine et comparer le passage exact avant de reprendre cette affirmation.");
 }
 const earned:string[]=[];
 if(lead){
   const evidence="Paroles "+at(first)+" — « "+lead[0]+" »";
   const action="Tester une ouverture directe sur « "+lead[2]+" » en gardant la suite du dialogue identique.";
   const test="A garde les deux questions. B retire uniquement « "+lead[1]+" ». Après 3 s, comparer la part des personnes qui identifient le sujet.";
   const diagnosis="La première question interpelle. La deuxième précise le sujet. Le découpage audio ne permet pas de dater chaque mot.";
   pair(diagnosis+" "+evidence,test);
   earned.push("L’ouverture associe une réaction à une question concrète. "+evidence);
   fixes.push({priority:1,diagnosis,evidence,action,test});
   // Match a distinctive term repeated by the voice and a sampled image.
   const terms=(s:string)=>norm(s).match(/[\p{L}]{5,}/gu)?.filter(w=>!/^(?:après|avant|comme|quand|alors|avoir|texte|écran|cette|celui|titre|entre|leurs|image|faire|personne|autre|aussi|scène|devant|encore|maintenant|étaient|pendant|depuis|toujours|parce|jamais|devait|avaient)$/.test(w))||[];
   for(const f of frames){
     if(f.timestampSeconds<first.end||suspect(f.observation))continue;
     const words=new Set(terms(f.observation));
     const seg=speech.find(s=>s.start>=first.end&&s.start<=f.timestampSeconds&&s.end>=f.timestampSeconds&&!suspect(s.text)&&terms(s.text).some(w=>words.has(w)));
     if(!seg)continue;
     const word=terms(seg.text).filter(w=>words.has(w)).slice(-1)[0];
     const fact="À "+clock(f.timestampSeconds)+", la narration et l’image reprennent « "+word+" » au même moment. "+clean(f.observation);
     earned.push(fact);
     pair(fact,"A garde le montage. B décale uniquement cette illustration d’une seconde. Comparer le rappel du terme « "+word+" » après visionnage.");
     break;
   }
   const quote=attributed[0];
   if(quote)pair("À "+at(quote)+", le dialogue cite une source. Cette mention seule ne confirme pas le récit.","Après vérification, comparer la citation orale seule à la même citation accompagnée de la référence à l’écran. Mesurer la compréhension de ce que la source confirme réellement.");
 }
 const firstLine=lead?"Accroche · "+at(first)+" — « "+lead[0]+" »":unclearVoice?"Première phrase incertaine. "+(tutorial?"Ouverture sur une commande du menu — « "+task+" ».":"Réécouter le début.") :!opening?"Aucune parole horodatée avant 3 s.":!usable?"Passage douteux dès l’ouverture. Réécouter avant citation.":(complete?"Première phrase":"Début transcrit, fin de phrase incertaine")+" · "+clock(first.start)+" — « "+sentence+" »";
 const screen=frames.map(f=>({at:f.timestampSeconds,t:clean(f.observation).match(/(?:surimpression|incrustation|texte|titre|sous.titre|écrit|mention|inscription|affiche)[^«"“]{0,80}?[«"“]([^»"”]+)[»"”]/i)?.[1]?.trim()||clean(f.observation).match(/(?:texte|titre|inscription|sous.titres?)(?:\s+[^:]{1,60}?:|\s*:)?\s+['‘](.+?)['’](?=[.,;!?]|\s|$)/i)?.[1]})).filter(x=>x.t&&!suspect(x.t));
 const early=screen.find(x=>x.at<3);
 const visual=initial&&menuText?"Libellé visible dès "+clock(initial.timestampSeconds)+" — « "+(task||menuText)+" ».":early?"Premier texte relevé à "+clock(early.at)+" — « "+early.t+" »":"Texte à l’écran non confirmé avant 3 s.";
 const pov=early&&/^pov\s*[:–-]/i.test(early.t||"");
 const goal=speech.find(x=>/\b(?:je veux|j.aimerais|mon objectif|je voudrais|je vise)\b/i.test(x.text)&&/\d|million|milliard/i.test(x.text)&&/euros?|€|dollars?/i.test(x.text)&&!suspect(x.text));
 const budget=goal&&speech.find(x=>x.start>goal.start&&x.start-goal.start<20&&/\bbudget\s*[,=:]?\s*(?:zéro|0\b|nul)/i.test(x.text)&&!suspect(x.text));
 const contrast=!!(pov&&goal&&budget);
 if(pov&&early&&usable&&!unclearVoice&&!tutorial&&!lead){
   const evidence=visual+" Paroles "+at(first)+" — « "+clean(first.text)+" ».";
   pair(evidence,"A garde le titre POV. B retire uniquement ce titre. À 3 s, demander qui est le personnage et ce qu’il essaie de faire.");
   earned.push("Le titre donne le point de vue du personnage dès l’ouverture. "+evidence);
 }
 if(contrast&&goal&&budget){
   const fact="Le décalage entre l’ambition et les moyens peut porter la blague. À "+clock(goal.start)+" — « "+clean(goal.text)+" ». À "+clock(budget.start)+" — « "+clean(budget.text)+" ».";
   earned.push(fact);
   pair(fact,"A garde la pause actuelle. B rapproche la réplique sur le budget de celle sur le revenu visé. Comparer les réactions à la chute lors d’un prétest.");
 }
 if(frames.filter(f=>f.timestampSeconds<3).length<2)notes.push("Moins de deux images interprétées avant 3 s. L’instant d’apparition du texte reste incertain.");
 if(!lead&&!tutorial&&!unclearVoice&&usable&&bridge&&(complete||/^(?:lancer|créer|ouvrir|vendre|gagner|développer)\s/i.test(clean(bridge.text)))){
   const part=clean(bridge.text).split(/(?<=[.!?…])\s+/)[0];
   const evidence=firstLine+" Suite à "+clock(bridge.start)+" — « "+part+" »";
   const diagnosis="La phrase se poursuit après 3 s. Le complément arrive dans le segment de "+clock(bridge.start)+".";
   const action="Afficher dès la première seconde le complément « "+part+" » en gardant la voix identique.";
   const test="A garde le montage actuel. B affiche ce complément dès 0–1 s. Comparer la compréhension à 3 s.";
   pair(diagnosis+" "+evidence,test);weaknesses.push(diagnosis);fixes.push({priority:1,diagnosis,evidence,action,test});
 }else if(!pov&&!lead&&!tutorial&&!unclearVoice&&usable){
   const slow=chunks.some(x=>x.start>=3);
   const timing=slow?" La suite transcrite dépasse 3 s.":first.end>3?" Le premier segment dépasse 3 s. La fin exacte de la phrase à 3 s reste incertaine.":"";
   pair(firstLine+timing, "A conserve l’entrée orale. B "+(sentence.endsWith("?")?"affiche la question dès la première seconde":"affiche le sujet de la première phrase dès la première seconde")+". Garder la voix et comparer la compréhension à 3 s.");
 }
 if(!pov&&!tutorial&&early)pair(visual,"A garde le premier texte observé. B en conserve les mots et le garde visible pendant les trois premières secondes. Comparer le rappel du sujet.");
 const cta=getCTA(r);
 const ctaLine=cta?"Appel au public "+(cta.src==="audio"?"transcrit":"visible")+" à "+cta.at+" — « "+cta.text+" »":likely||"Appel au public non confirmé dans la vidéo.";
 if(cta)pair(ctaLine,"Comparer l’appel de "+cta.at+" à une version qui en précise le bénéfice. Mesurer la même action.");
 if(!initial&&!early&&screen.length&&screen[0].at>=3){
   const t=screen[0];pair("Premier texte documenté à "+clock(t.at)+" — « "+t.t+" ». Son apparition exacte reste inconnue.","À instant identique, comparer le texte observé à une version illustrée par un exemple. Mesurer le rappel du message.");
 }
 const absolute=/\b(?:toujours|jamais|pas besoin de|pas besoin d['’]|aucun risque|always|never|guaranteed)\b/i;
 const hypothetical=/par exemple|imagine|suppos|hypoth|si (?:tu|vous|on|je)|admettons|for example|what if/i;
 const pricing=/(?:prix|tarif|coûte|vendu à|à partir de|par mois|au lieu de|seulement|pour seulement|abonnement à|price|costs)/i;
 const metric=/(?:\d[\d .,]*\s*(?:%|clients?\b|couples?\b|ventes?\b|utilisateurs?\b|abonnés?\b|fois\b|customers?\b|sales\b))/i;
 const seen=new Set<string>();
 let offerSignal=false;
 const sources=speech.map(s=>({text:clean(s.text),at:s.start,origin:"Paroles"}));
 if(!speech.length)for(const t of clean(r.transcript).split(/(?<=[.!?])\s+/))if(t)sources.push({text:t,at:NaN,origin:"Transcription"});
 for(const x of screen)if(x.t)sources.push({text:x.t,at:x.at,origin:"Image"});
 for(const t of r.onScreenText||[])if(clean(t))sources.push({text:clean(t),at:NaN,origin:"Texte sans repère"});
 for(const s of sources){
   const t=usable&&bridge&&s.origin==="Paroles"&&s.at===first.start&&/pour\s*$/i.test(s.text)?sentence:s.text;
   if(suspect(t)||t.endsWith("?"))continue;
   if(/^(?:je veux|j.aimerais|je voudrais|je souhaite|je rêve de|je vise)\s/i.test(t)&&!/(?:garanti|notre offre|je vous promets)/i.test(t))continue;
   const hyp=hypothetical.test(t);
   const cost=!hyp&&money.test(t)&&pricing.test(t)&&!absolute.test(t)&&/(?:offre|formation|produit|tarif|prix de|abonnement|coaching|programme|pack|service|essai|livre|produit|cours|forfait)/i.test(t);
   const result=!hyp&&(metric.test(t)||money.test(t)&&outcome.test(t));
   const terms=!hyp&&free.test(t)&&offer.test(t);
   const narrative=/presque toujours|toujours (?:pas|marié|en cours|là)|(?:suis|sont|était|est|serait|semble|reste|fume) toujours|thought|i always|jouera jamais/i;
   const abs=(!narrative.test(t)&&absolute.test(t)&&!/(?:toujours|jamais|always|never|about|pour|de|du|un|une|le|la|les|à|did)\s*$/i.test(t))||/garanti(?:e|s)?\b/i.test(t);
   if(cost||terms)offerSignal=true;
   if(!abs&&!cost&&!result&&!terms)continue;
   const key=norm(t).replace(/\s/g,"");
   if(seen.has(key))continue;
   seen.add(key);
   const label=abs?"Formulation absolue à contextualiser":cost?"Tarif annoncé à vérifier":terms?"Conditions à documenter":"Chiffre déclaré, source à vérifier";
   const ref=s.origin+(valid(s.at)?" · "+clock(s.at):"")+" — « "+t+" »";
   claims.push(label+" · "+ref);
   if(!valid(s.at)||(!offerSignal&&!cta&&!abs&&!/clients?|couples?|ventes?|gagn|chiffre d.affaires|réalis|revenu|encaiss/i.test(t)))continue;
   if(result&&duration&&s.at>=.7*duration)pair("Résultat annoncé tardivement à "+clock(s.at)+" sur "+clock(duration)+". "+ref,"Après vérification, avancer le résultat de "+clock(s.at)+" avant 3 s. Mesurer le rappel du chiffre.");
   else if(abs)pair("La formulation appelle une nuance. "+ref,"À "+clock(s.at)+", comparer une formulation conditionnelle à un exemple concret documenté. Mesurer la crédibilité perçue.");
   else if(terms||cost)pair("Conditions annoncées. "+ref,"À "+clock(s.at)+", comparer le message actuel à une explication du coût total. Mesurer la compréhension du tarif.");
   else if(result)pair("Un chiffre est avancé sans vérification indépendante. "+ref,"Après vérification, comparer la mention de "+clock(s.at)+" avec et sans référence visible à la source. Mesurer la confiance.");
 }
 const q=speech.find(x=>x.start>=3&&x.start<30&&norm(x.text).length>=10&&!clean(x.text).startsWith("?")&&clean(x.text).endsWith("?")&&!suspect(x.text)&&!gross.test(x.text)&&!chunks.includes(x));
 if(q&&opening&&!lead&&!/^(?:attends|quoi|ah bon|vraiment|comment ça|sérieux)[ ,!?]*$/i.test(clean(q.text)))pair("Question à "+clock(q.start)+" — « "+clean(q.text)+" »","Comparer le montage actuel à une ouverture par la question de "+clock(q.start)+". Mesurer la rétention à 3 s.");
 if(vulgar.length)pair("Langage potentiellement sensible dès "+clock(vulgar[0].start)+".","En prétest interne, comparer ce passage avec et sans masquage sonore. Évaluer son adéquation à la marque.");
 const conversation=frames.some(f=>/conversation|deux personnes|intervenants|discussion|dialogue|split.screen/i.test(f.observation));
 const humour=frames.some(f=>/humour|humoristique|rire|\brit\b/i.test(f.observation));
 const kind=offerSignal?"Offre possible, diffusion payante non confirmée.":conversation&&!cta&&!r.advertiserSignal?"Conversation"+(humour?" à tonalité humoristique":"")+" qui ressemble à un contenu organique.":"Nature publicitaire non établie.";
 const adaptive=r.networkReading;
 if(adaptive){
   const cards=(r.qualityReview?.status==="reviewed"&&Array.isArray(adaptive.cards)?adaptive.cards:[]).filter(p=>{
     if(!p||typeof p.claim!=="string"||!r.whyItWorks?.includes(p.claim)||suspect(p.claim)||typeof p.test!=="string")return false;
     const refs=Array.from(p.claim.matchAll(/\n\[Source : (Audio|Capture IA) (\d{2,}:[0-5]\d) — « ([\s\S]*?) »\](?=\n\[Source : |$)/gu));
     return refs.length>0&&refs.length===p.claim.split("[Source : ").length-1&&refs.every(m=>m[1]==="Audio"?speech.some(s=>clock(s.start)===m[2]&&clean(s.text)===clean(m[3])):frames.some(f=>clock(f.timestampSeconds)===m[2]&&clean(f.observation)===clean(m[3])));
   }).slice(0,3);
   const title=cards.length&&cards.length===adaptive.cards.length&&clean(adaptive.profile)||"Format à confirmer";
   const decision=cards.length?title+" · "+cards[0].claim.split("[Source")[0].trim():title+" · Aucun procédé suffisamment étayé pour orienter le montage.";
   if(!cards.length)notes.push("Lecture contextuelle non validée. Consulter les observations horodatées.");
   return {earned:[] as string[],attributed:!!attributed.length,tutorial:false,verdict:decision,insights:cards.map(p=>p.claim),tests:cards.map(p=>suspect(p.test)||(!cta&&ctaTopic.test(p.test))?"":p.test),claims,rhythm,notes,cta,ctaLine,firstLine,visual,fixes:[],weaknesses:[],hasData:true};
 }
 const verdict=contrast&&!offerSignal&&!cta&&!r.advertiserSignal?"Sketch probable. Tester le délai entre le revenu rêvé et la révélation du budget zéro. Aucune offre confirmée.":(tutorial?"Tutoriel de configuration. ":"")+kind+" "+(fixes[0]?.action|| (usable?"Comparer la compréhension du début à 3 s.":early?"Vérifier l’accord entre le titre et la voix.":"Vérifier l’ouverture sur la vidéo avant de conclure."));
 return {earned,attributed:!!attributed.length,tutorial,verdict,insights,tests,claims,rhythm,notes,cta,ctaLine,firstLine,visual,fixes,weaknesses,hasData:!!peak||!!sources.length||!!frames.length};
}
export function checkInstagram(r:AnalysisResult, advertiserSignal=false):AnalysisResult{
 const b=agency({...r,advertiserSignal});
 if(!b.hasData)return r;
 const d=r.diagnosticV15,c=b.cta;
 const matched=(source:string,time:string,excerpt:string)=>!!norm(excerpt)&&!doubtful.test(excerpt)&&(source==="audio"?r.transcriptSegments?.some(s=>valid(s.start)&&clock(s.start)===time&&norm(s.text)===norm(excerpt)):source==="visual"&&r.visualAnalysisAvailable&&r.visualTimeline?.some(f=>f.evidence==="observed"&&f.timecode===time&&norm(f.observation)===norm(excerpt)));
 const supported=(claim:string,excerpt:string)=>norm(claim).length>=8&&norm(claim)===norm(excerpt);
 const unsupported=(s?:string)=>/(?:\bficti(?:f|ve|fs|ves)\b|inventée? de toutes pièces|histoire (?:réelle|vraie)|fait avéré|information vérifiée)/i.test(clean(s));
 const relevant=(s:string)=>!unsupported(s)&&!doubtful.test(s)&&!cutTopic.test(s)&&(!ctaTopic.test(s)||!!c&&norm(s).includes(norm(c.text)));
 const commercial=advertiserSignal||!!c||!!r.sourceEvidence?.descriptionCtas?.length||b.verdict.includes("Offre possible");
 const candidates=d?.tests?.filter(t=>{
   if(r.networkReading && !t.verifiedEvidence)return false;
   const text=[t.variant,t.change,t.hypothesis,t.whatToObserve].join(" ");
   if(!commercial&&/\b(?:offre|produit|achat|conversion|tarif|vente)\b|service proposé/i.test(text))return false;
   if(doubtful.test(t.verifiedEvidence?.excerpt||"")||doubtful.test(text)||cutTopic.test(text))return false;
   if(!ctaTopic.test(text))return !/(?:texte blanc|fond transparent|peu visible|illisible|paresse)/i.test(text);
   const e=t.verifiedEvidence;
   return !!c&&!!e&&e.source===c.src&&e.timecode===c.at&&norm(e.excerpt)===norm(c.text);
 }).map(t=>{
   const e=t.verifiedEvidence;
   if(!e)return t;
   const found=e.source==="audio"?r.transcriptSegments?.some(s=>valid(s.start)&&clock(s.start)===e.timecode&&norm(s.text)===norm(e.excerpt)):r.visualTimeline?.some(f=>f.evidence==="observed"&&f.timecode===e.timecode&&norm(f.observation)===norm(e.excerpt));
   return found&&norm(e.excerpt)&&!doubtful.test(e.excerpt)&&(ctaTopic.test([t.change,t.hypothesis].join(" "))||supported(t.hypothesis||"",e.excerpt))?t:{...t,verifiedEvidence:null};
 });
 const a=candidates?.find(t=>/^(?:version\s+)?a$/i.test(clean(t.variant))&&clean(t.change));
 const alt=candidates?.find(t=>/^(?:version\s+)?b$/i.test(clean(t.variant))&&clean(t.change));
 const checked=a&&alt&&norm(a.change)!==norm(alt.change)?[a,alt]:[];
 const notes=[...b.notes];
 if((d?.tests?.length||0)>(checked?.length||0))notes.push("Le diagnostic affiche uniquement des paires A/B distinctes après contrôle. Les propositions de la synthèse restent des hypothèses.");
 const anchored=(r.priorityFixes||[]).filter(f=>relevant(f.diagnosis)&&relevant(f.action)&&relevant(f.test)&&r.qualityReview?.anchors?.some(a=>matched(a.source,a.timecode,a.excerpt)&&supported(f.diagnosis,a.excerpt)&&norm(f.evidence).includes(norm(a.excerpt))&&f.evidence.includes(a.timecode)));
 const priorities=[...b.fixes,...anchored].slice(0,3).map((f,i)=>({...f,priority:i+1}));
 const safe=(a?:string[])=>a?.filter(relevant);
 const contextual=(items?:string[])=>items?.filter(s=>!unsupported(s)&&!doubtful.test(s));
 const advice=safe(d?.recommendations)?.filter(s=>commercial||!/(?:offre|produit|achat|conversion|commercial|pertinence marketing)/i.test(s));
 return {...r,advertiserSignal,summary:b.verdict,
   angle:unsupported(r.angle)?"Récit présenté dans la vidéo. Son statut factuel reste à vérifier.":r.angle,
   structure:unsupported(r.structure)?"Voir la chronologie des paroles et des images.":r.structure,
   psychology:contextual(r.psychology),whyItWorks:contextual(r.whyItWorks),
   hook:b.firstLine,visualHook:{observation:b.visual},
   pacing:{observation:b.rhythm},
   ctaAnalysis:c?{status:"explicit",text:c.text,timecode:c.at,evidenceSource:c.src}:{status:"unknown",evidenceSource:"none"},
   review191k:true,reviewFlags:notes,
   strengths:Array.from(new Set([...b.earned,...(b.tutorial?[b.insights[0]]:[]),...(safe(r.strengths)||[])])),weaknesses:[...b.weaknesses,...anchored.map(x=>x.diagnosis)],recreateIdeas:safe(r.recreateIdeas),
   priorityFixes:priorities,
   qualityReview:r.qualityReview?{...r.qualityReview,notes:safe(r.qualityReview.notes),anchors:r.qualityReview.anchors?.filter(a=>matched(a.source,a.timecode,a.excerpt)&&supported(a.claim,a.excerpt)&&relevant(a.claim))}:r.qualityReview,
   diagnosticV15:d?{...d,ctaType:c?"explicite":"non confirmé",ctaEvidence:b.ctaLine,tests:checked,
     synopsis:b.verdict,
     hypotheses:safe(d.hypotheses),recommendations:advice,facts:safe(d.facts),limitations:[...(d.limitations||[]),...notes]}:d
 };
}
export function delta(a:Uint8ClampedArray,b:Uint8ClampedArray){
 let sum=0;
 for(let i=0;i<a.length;i+=4)sum+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
 return sum/(a.length/4*3*255);
}
