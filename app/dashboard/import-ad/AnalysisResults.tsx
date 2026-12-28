"use client";
import AgencyBrief from "./AgencyBrief";
import { agency, checkInstagram } from "./agencyMetrics";
import CreativeVideoEvidence, { diagnosticSource } from "@/components/CreativeVideoEvidence";


export type AnalysisResult = {
  advertiserSignal?:boolean; review191k?:boolean; networkReading?:{profile:string;cards:Array<{claim:string;test:string}>}; reviewFlags?:string[];
  diagnosticV15?: {
    objective?: string;
    synopsis?: string;
    facts?: string[];
    hypotheses?: string[];
    ctaType?: string;
    ctaEvidence?: string;
    recommendations?: string[];
    tests?: Array<{variant?: string; hypothesis?: string; change?: string; whatToObserve?: string; verifiedEvidence?: {source:"audio"|"visual";excerpt:string;timecode:string} | null}>;
    limitations?: string[];
  } | null;
  videoIntelligenceV16?: {
    version?: string; durationSeconds?: number; coverageSeconds?: number;
    videoWidth?: number | null; videoHeight?: number | null;
    frameRate?: number | null; hasAudio?: boolean | null;
    meanChangePercent?: number | null; samplingHz?: number;
    samples?: Array<{second:number;changePercent:number|null}>;
    limitations?: string[];
  };
  qualityReview?: {
    status: "reviewed" | "unavailable";
    notes?: string[];
    anchors?: Array<{claim:string;source:"visual"|"audio";timecode:string;excerpt:string}>;
    coverage?: string;
  };

  analysisMode?: "image" | "metadata_only" | "video_audio" | "video_visual";
  transcript?: string;
  transcriptSegments?: Array<{start:number;end:number;text:string}>;
  summary?: string;
  hook?: string;
  structure?: string;
  angle?: string;
  psychology?: string[];
  strengths?: string[];
  weaknesses?: string[];
  recreateIdeas?: string[];
  similarHooks?: string[];
  similarAngles?: string[];
  scriptPrompt?: string;
  viralScore?: string;
  whyItWorks?: string[];
  howToBeat?: string[];
  adsAngles?: string[];
  creativeType?: string;
  sourceEvidence?: {
    websiteMentions?: string[];
    descriptionCtas?: string[];
    sourceLabel?: "description";
  };
  visualAnalysisAvailable?: boolean;
  visualAnalysisNote?: string;
  durationSeconds?: number;
  frameCount?: number;
  visualTimeline?: Array<{
    frameIndex: number;
    timestampSeconds: number;
    timecode: string;
    label: string;
    observation: string;
    assessment: "strong" | "medium" | "weak" | "neutral";
    attentionRisk: "low" | "medium" | "high" | "unknown";
    evidence: "observed" | "estimated";
  }>;
  visualHook?: {
    observation?: string;
    assessment?: string;
    evidence?: string;
  };
  pacing?: {
    observation?: string;
    assessment?: string;
    evidence?: string;
  };
  proofAnalysis?: {
    status?: "observed" | "not_observed" | "unknown";
    observation?: string;
    evidenceSource?: "visual" | "audio" | "imported" | "none";
  };
  ctaAnalysis?: {
    status?: "explicit" | "implicit" | "absent" | "unknown";
    text?: string;
    timecode?: string;
    evidenceSource?: "visual" | "audio" | "imported" | "none";
    explanation?: string;
  };
  onScreenText?: string[];
  priorityFixes?: Array<{
    priority: number;
    diagnosis: string;
    evidence: string;
    action: string;
    test: string;
  }>;
  dataIntegrity?: {
    observed?: string[];
    estimated?: string[];
    imported?: string[];
    unavailableMetrics?: string[];
  };
};

type Props = {
  sourcePlatform?: string;
  videoName?: string;
  capturedCta?: string;
  videoSrc?: string;
  youtubeVideoId?: string;
  onPlayerReady?: (ready: boolean) => void;
  result: AnalysisResult;
  fallbackCreativeType?: string;
};

function Card({ title, items }: { title: string; items?: string[] }) {
  const values = items?.length ? items : ["Aucun élément disponible."];

  return (
    <article className="rounded-3xl border border-white/10 bg-[#151526] p-6">
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <div className="mt-5 space-y-3">
        {values.map((item, index) => (
          <div
            key={`${title}-${index}`}
            className="rounded-2xl border border-white/10 bg-black/15 p-4"
          >
            <p className="text-sm leading-6 text-white/75">{item}</p>
          </div>
        ))}
      </div>
    </article>
  );
}


function Block({ title, children }: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <article className="rounded-3xl border border-white/10 bg-[#151526] p-6">
      <h3 className="mb-4 text-lg font-semibold text-white">{title}</h3>
      {children}
    </article>
  );
}

function ListBlock({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  );
}

export default function AnalysisResults({
  result:rawResult,
  fallbackCreativeType,
  capturedCta,
  videoSrc,
  youtubeVideoId,
  onPlayerReady,
  sourcePlatform, videoName,
}: Props) {

  const sourceKey=String(sourcePlatform||"").toLowerCase().replace(/[\s_-]+/g,"");
  const channel=/^(?:instagram(?:reels?)?|ig)$/.test(sourceKey)?"Instagram":/^tiktok(?:ads)?$/.test(sourceKey)?"TikTok":/^(?:youtube|yt)(?:shorts?)?$/.test(sourceKey)?"YouTube":/^(?:meta(?:ads(?:library)?)?|facebook(?:ads|reels?)?|fb)$/.test(sourceKey)?"Meta / Facebook":"";
  const enabled=!!channel && (!!rawResult.networkReading || channel==="Instagram");
  const result=enabled && rawResult.analysisMode!=="image" && !rawResult.review191k ? checkInstagram(rawResult,!!capturedCta) : rawResult;
  const brief = enabled && result.analysisMode !== "image" ? agency(result) : null;
  const showBrief = !!brief?.hasData;
  const detail = <>
      <div className="grid min-w-0 items-start gap-5 lg:grid-cols-1">
        <div className="min-w-0 space-y-4">

        </div>
        <aside className="min-w-0">
<div className="rounded-3xl border border-purple-400/20 bg-[#151526] p-6 md:p-8">
        <div className="flex flex-col gap-4 ">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-purple-400">
              Creative Intelligence
            </p>
            <h2 className="mt-2 text-2xl font-bold text-white">
              Diagnostic créatif
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-white/55">
              Analyse du transcript, du contexte transmis par l’extension et, si
              disponibles, des images réellement décodées.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white/65">
              {result.creativeType || fallbackCreativeType || "Créatif"}
            </span>

          </div>
        </div>

        {(result.sourceEvidence?.websiteMentions?.length || result.sourceEvidence?.descriptionCtas?.length) ? (
          <div className="mt-6 rounded-2xl border border-cyan-400/20 bg-cyan-500/[0.06] p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200">
              Preuves issues de la description · non vérifiées dans la vidéo
            </p>
            {result.sourceEvidence?.websiteMentions?.length ? (
              <p className="mt-2 text-sm leading-6 text-white/70">
                Site(s) cité(s) : {result.sourceEvidence.websiteMentions.join(" · ")}. Cela ne confirme pas l'identité de l'annonceur.
              </p>
            ) : null}
            {result.sourceEvidence?.descriptionCtas?.length ? (
              <p className="mt-2 text-sm leading-6 text-white/70">
                CTA écrit(s) : {result.sourceEvidence.descriptionCtas.join(" · ")}. Leur présence à l'écran ou à l'oral n'a pas été démontrée.
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="mt-7 grid gap-4 grid-cols-1">
          <article className="rounded-2xl border border-white/10 bg-black/15 p-5 col-span-1">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-purple-300">
              Résumé stratégique
            </p>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-white/75">
              {showBrief ? result.diagnosticV15?.synopsis || brief?.verdict : result.summary || "Résumé non disponible."}
            </p>
          </article>

          <article className="rounded-2xl border border-white/10 bg-black/15 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-fuchsia-300">
              Hook
            </p>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-white/75">
              {result.hook || "Hook non détecté."}
            </p>
          </article>

          <article className="rounded-2xl border border-white/10 bg-black/15 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-purple-300">
              Angle marketing
            </p>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-white/75">
              {result.angle || "Angle non détecté."}
            </p>
          </article>


          <article className="rounded-2xl border border-violet-400/30 bg-violet-500/[0.06] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-violet-300">
              CTA · Appel à l’action
            </p>

            <div className="mt-4 space-y-3 text-sm text-white/80">

              <div>
                <p className="text-xs text-white/50">Bouton publicitaire</p>
                <p className="mt-1 font-semibold">
                  {capturedCta?.match(/voir le profil instagram$/i)?.[0]
                    || capturedCta
                    || "Non détecté"}
                </p>
              </div>

              <div>
                <p className="text-xs text-white/50">Description publicitaire</p>
                {result.sourceEvidence?.descriptionCtas?.length
                  ? result.sourceEvidence.descriptionCtas.map((text, i) => (
                      <p key={i} className="mt-1">{text}</p>
                    ))
                  : <p className="mt-1">Non confirmé</p>}
              </div>

              <div>
                <p className="text-xs text-white/50">CTA visible dans la vidéo</p>
                <p className="mt-1">
                  {result.ctaAnalysis?.evidenceSource === "visual"
                    && result.ctaAnalysis?.text
                    && ["explicit", "implicit"].includes(result.ctaAnalysis.status || "")
                    ? result.ctaAnalysis.text
                    : "Non confirmé dans les captures"}
                </p>
                {result.ctaAnalysis?.evidenceSource === "visual"
                  && result.ctaAnalysis?.timecode && (
                    <p className="mt-1 text-violet-300">{result.ctaAnalysis.timecode}</p>
                  )}
              </div>

              <div>
                <p className="text-xs text-white/50">CTA prononcé</p>
                <p className="mt-1">
                  {showBrief ? (brief?.cta?.src==="audio"?brief.cta.text:brief?.cta?"Non confirmé":brief?.ctaLine) : result.ctaAnalysis?.evidenceSource === "audio"
                    && result.ctaAnalysis?.text
                    && ["explicit", "implicit"].includes(result.ctaAnalysis.status || "")
                    ? result.ctaAnalysis.text
                    : result.transcript?.match(/rendez-vous\s+(?:au|dans\s+le)\s+magasin[^.!?\n]{1,100}/i)?.[0]
                      || (result.ctaAnalysis?.evidenceSource === "audio"
                        && ["implicit", "explicit"].includes(result.ctaAnalysis.status || "")
                        ? "Appel oral identifié — formulation non confirmée"
                        : "Non confirmé")}
                </p>
              </div>

            </div>
          </article>

<article className="rounded-2xl border border-white/10 bg-black/15 p-5 col-span-1">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
              Structure du contenu
            </p>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-white/75">
              {result.structure || "Structure non détectée."}
            </p>
          </article>
        </div>
      </div>
        </aside>
      </div>

<article className="rounded-3xl border border-cyan-400/20 bg-[#121826] p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
              Creative Debugger · Analyse visuelle
            </p>
            <h3 className="mt-2 text-xl font-bold text-white">
              {result.analysisMode === "image"
                ? "Analyse du visuel publicitaire statique"
                : result.visualAnalysisAvailable
                  ? "Ce qui a été observé dans la vidéo"
                  : "Vérification des images vidéo"}
            </h3>
          </div>
          <span className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
            result.analysisMode === "image" || result.visualAnalysisAvailable
              ? "border-emerald-400/20 bg-emerald-500/10 text-emerald-200"
              : "border-amber-400/20 bg-amber-500/10 text-amber-200"
          }`}>
            {result.analysisMode === "image"
              ? "Image statique analysée"
              : result.visualAnalysisAvailable
                ? "Captures réelles analysées"
                : "Vidéo indisponible : analyse textuelle"}
          </span>
        </div>

        <p className="mt-4 text-sm leading-6 text-white/60">
          {result.visualAnalysisNote ||
            "L’analyse distingue les observations réelles, les estimations créatives et les données importées."}
        </p>

        {result.visualAnalysisAvailable && result.visualTimeline?.length ? (
          <p className="mt-4 text-xs text-white/50">Les scènes horodatées sont regroupées dans la timeline des preuves ci-dessus.</p>
        ) : null}

        {result.visualAnalysisAvailable ? (
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-black/15 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-white/40">Hook visuel</p>
              <p className="mt-2 text-sm leading-6 text-white/70">
                {result.visualHook?.observation || "Non déterminable."}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/15 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-white/40">Rythme</p>
              <p className="mt-2 text-sm leading-6 text-white/70">
                {showBrief ? "Voir les variations de pixels dans la synthèse agence." : result.pacing?.observation || "Non déterminable."}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/15 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-white/40">Invitation ou CTA repéré dans le contenu</p>
              <p className="mt-2 text-sm leading-6 text-white/70">
                {showBrief ? brief?.ctaLine : result.ctaAnalysis?.status || "unknown"}
                {!showBrief && result.ctaAnalysis?.text ? ` · ${result.ctaAnalysis.text}` : ""}
              </p>
              <p className="mt-2 text-xs leading-5 text-white/45">
                Source : {result.ctaAnalysis?.evidenceSource || "none"}
                {result.ctaAnalysis?.timecode ? ` · ${result.ctaAnalysis.timecode}` : ""}
              </p>
            </div>
          </div>
        ) : null}
      </article>

      {result.priorityFixes?.length ? (
        <article className="rounded-3xl border border-fuchsia-400/20 bg-[#151526] p-6 md:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-300">
            {showBrief ? (result.priorityFixes.length===1?"1 correction prioritaire":result.priorityFixes.length+" corrections prioritaires") : "3 corrections prioritaires"}
          </p>
          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            {result.priorityFixes.map((fix) => (
              <div key={fix.priority} className="rounded-2xl border border-white/10 bg-black/15 p-5">
                <p className="text-xs font-semibold text-fuchsia-200">Priorité {fix.priority}</p>
                <p className="mt-2 text-sm font-semibold text-white">{fix.diagnosis}</p>
                <p className="mt-2 text-sm leading-6 text-white/60">{fix.evidence}</p>
                <p className="mt-3 text-sm leading-6 text-white/75">À faire : {fix.action}</p>
                {fix.test ? (
                  <p className="mt-2 text-xs leading-5 text-cyan-200/75">Test : {fix.test}</p>
                ) : null}
              </div>
            ))}
          </div>
        </article>
      ) : null}

      {result.dataIntegrity ? (
        <article className="rounded-3xl border border-white/10 bg-[#11111B] p-6">
          <h3 className="text-lg font-semibold text-white">Transparence des données</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-emerald-400/10 bg-emerald-500/[0.04] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">Observé / importé</p>
              <p className="mt-2 text-sm leading-6 text-white/60">
                {[...(result.dataIntegrity.observed || []), ...(result.dataIntegrity.imported || [])]
                  .filter(Boolean)
                  .join(" · ") || "Aucune donnée disponible."}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-400/10 bg-amber-500/[0.04] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-200">Estimé / non disponible</p>
              <p className="mt-2 text-sm leading-6 text-white/60">
                {[...(result.dataIntegrity.estimated || []), ...(result.dataIntegrity.unavailableMetrics || [])]
                  .filter(Boolean)
                  .join(" · ") || "Aucune estimation."}
              </p>
            </div>
          </div>
        </article>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Analyse psychologique" items={result.psychology} />
        <Card
          title="Procédés créatifs · performance non mesurée"
          items={result.whyItWorks}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {(!showBrief||!!result.strengths?.length)&&<Card title="Forces" items={result.strengths} />}
        {(!showBrief||!!result.weaknesses?.length)&&<Card title="Faiblesses" items={result.weaknesses} />}
      </div>

      <details className="rounded-3xl border border-white/10 bg-[#151526] p-5 md:p-6">
        <summary className="cursor-pointer text-sm font-semibold text-violet-200">Pistes créatives complémentaires : hooks, angles et brief de script</summary>
        <div className="mt-5 space-y-5">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Idées à reproduire" items={result.recreateIdeas} />
        <Card title="Hooks similaires" items={result.similarHooks} />
        <Card title="Angles similaires" items={result.similarAngles} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Comment faire mieux" items={result.howToBeat} />
        <Card
          title="Nouveaux angles publicitaires"
          items={result.adsAngles}
        />
      </div>

      <article className="rounded-3xl border border-purple-400/20 bg-gradient-to-br from-purple-500/10 to-fuchsia-500/[0.06] p-6 md:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-purple-300">
          Prompt de script
        </p>
        <div className="mt-5 rounded-2xl border border-white/10 bg-black/20 p-5">
          <p className="whitespace-pre-wrap text-sm leading-7 text-white/75">
            {result.scriptPrompt || "Aucun prompt de script disponible."}
          </p>
        </div>
      </article>

        </div>
      </details>

      {result.transcript ? (
        <article className="rounded-3xl border border-white/10 bg-[#151526] p-6">
          <h3 className="text-lg font-semibold text-white">
            Transcription détectée
          </h3>
          <div className="mt-5 max-h-96 overflow-y-auto rounded-2xl border border-white/10 bg-black/15 p-5">
            <p className="whitespace-pre-wrap text-sm leading-7 text-white/65">
              {result.transcript}
            </p>
          </div>
        </article>
      ) : null}

{result.qualityReview && (
              <Block title="Contrôle qualité · seconde lecture">
                <div className="space-y-3 text-sm text-white/75">
                  <p className="font-semibold text-violet-200">{result.qualityReview.status === "reviewed"
                    ? "Relecture de cohérence IA effectuée"
                    : "Relecture supplémentaire indisponible"}</p>
                  <p className="text-xs text-white/50">Une seconde lecture IA peut réduire les contradictions, mais ne prouve ni l'authenticité des événements ni les performances publicitaires.</p>
                  {!!result.qualityReview.notes?.length && (
                    <details className="rounded-xl border border-white/10 bg-white/[0.025] p-3">
                      <summary className="cursor-pointer text-xs font-semibold text-white/70">
                        Vérifications et réserves ({result.qualityReview.notes.length})
                      </summary>
                      <div className="mt-3"><ListBlock items={result.qualityReview.notes} /></div>
                    </details>
                  )}
                  {!!result.qualityReview.anchors?.length && <div className="space-y-2">
                    <p className="text-sm font-semibold text-white/80">Extraits retrouvés dans les sources</p>
                    {result.qualityReview.anchors.map((item, i) => (
                      <div key={`${item.timecode}-${i}`} className="rounded-xl border border-white/10 bg-white/[0.025] p-3 text-xs text-white/70">
                        <p className="text-violet-200">{item.source === "visual" ? "Image échantillonnée" : "Paroles"}{item.timecode ? ` · ${item.timecode}` : " · horodatage non confirmé"}</p>
                        <p className="mt-1">{item.claim}</p>
                        <p className="mt-1 italic text-white/50">« {item.excerpt} »</p>
                      </div>
                    ))}
                  </div>}
                </div>
              </Block>
            )}
            {result.diagnosticV15 && (
              <Block title={`Diagnostic unifié · ${diagnosticSource(result)}`}>
                <div className="space-y-4 text-sm leading-6 text-white/75">
                  <p className="text-xs text-violet-300">Sources disponibles : {diagnosticSource(result)}. Les déclarations sont distinctes des faits vérifiés. Les mesures de pixels ne sont pas des performances publicitaires.</p>
                  {result.diagnosticV15.objective && <p><strong>Objectif déclaré ou non déterminé :</strong> {result.diagnosticV15.objective}</p>}
                  {result.diagnosticV15.synopsis && !showBrief && <p><strong>Lecture d'ensemble :</strong> {result.diagnosticV15.synopsis}</p>}
                  {!!result.diagnosticV15.facts?.length && <div><strong>Éléments observables ou déclarés</strong><ListBlock items={result.diagnosticV15.facts} /></div>}
                  
                  {(result.diagnosticV15.ctaType || result.diagnosticV15.ctaEvidence) && <p><strong>Appel à l'action · {result.diagnosticV15.ctaType || "non déterminé"} :</strong> {result.diagnosticV15.ctaEvidence || "Non vérifiable."}</p>}
                  {!!result.diagnosticV15.recommendations?.length && <div><strong>Améliorations fondées sur le contenu</strong><ListBlock items={result.diagnosticV15.recommendations} /></div>}
                  {!!result.diagnosticV15.tests?.length && <div className="grid gap-3 md:grid-cols-2">
                    {result.diagnosticV15.tests.map((test, i) => (
                      <div key={`${test.variant || "test"}-${i}`} className="rounded-xl border border-violet-400/20 bg-violet-500/[0.05] p-4">
                        <p className="font-semibold text-violet-200">Version {test.variant || (i === 0 ? "A" : "B")}</p>
                        
                        {test.change && <p><strong>Modification :</strong> {test.change}</p>}
                        {test.whatToObserve && <p><strong>À mesurer après diffusion :</strong> {test.whatToObserve}</p>}
                        {test.verifiedEvidence?.timecode ? (
                          <div className="mt-3 border-t border-violet-300/15 pt-3 text-xs text-white/65">
                            <p><strong>Extrait retrouvé dans les sources</strong> · {test.verifiedEvidence.source === "audio" ? "paroles transcrites" : "observation de capture IA échantillonnée"} · {test.verifiedEvidence.timecode}</p>
                            <p className="mt-1 italic">« {test.verifiedEvidence.excerpt} »</p>

                          </div>
                        ) : <p className="mt-3 text-xs text-white/40">Aucun extrait horodaté confirmé pour cette variante. Variante proposée ; aucun résultat mesuré.</p>}
                      </div>
                    ))}
                  </div>}
                  {!!result.diagnosticV15.limitations?.length && <div><strong>Limites et points non vérifiés</strong><ListBlock items={result.diagnosticV15.limitations} /></div>}
                </div>
              </Block>
            )}
  </>;
  return (
    <section className="mt-8 space-y-6">
      {brief?.hasData && <AgencyBrief channel={channel} b={brief} src={videoSrc}/>}
          {result.analysisMode !== "image" && <CreativeVideoEvidence sourcePlatform={sourcePlatform} videoName={videoName} result={result} videoSrc={videoSrc} youtubeVideoId={youtubeVideoId} onPlayerReady={onPlayerReady}/>}
      {showBrief ? <details open className="space-y-5">
        <summary className="cursor-pointer rounded-xl border border-white/15 p-4 text-white">Diagnostic détaillé, transcription et sources</summary>
        {detail}
      </details> : detail}
            </section>
  );
}
