const platforms = [
  ["Meta", "Stable", "Meta Ads Library", "https://www.facebook.com/ads/library/", "Analyse des publicités depuis Meta Ads Library."],
  ["TikTok", "Stable", "TikTok Creative Center", "https://ads.tiktok.com/creative/creativeCenter/trends?region=france", "Import direct depuis TikTok Creative Center."],
  ["YouTube", "Stable", "YouTube", "https://www.youtube.com/", "Vidéos et Shorts : analyse par lien ou capture autorisée avec l’icône Chrome."],
  ["Instagram", "Beta", "Instagram", "https://www.instagram.com/", "Posts et Reels : import ou capture autorisée. Certaines vidéos peuvent être indisponibles."],
];

export default function ExtensionsPage() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-7">
      <header>
        <div className="mb-3 inline-flex rounded-full border border-violet-400/15 bg-violet-500/[0.08] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-300">
          Browser Intelligence
        </div>
        <h1 className="text-3xl font-bold tracking-[-0.035em] text-white md:text-4xl">Extensions</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">
          Capturez une créa directement depuis sa plateforme et envoyez-la vers UGC Growth.
        </p>
      </header>

      <div className="rounded-xl border border-white/10 p-4 text-sm leading-6 text-white/75">L’extension importe les informations et médias choisis pour l’analyse. En mode capture, l’audio et la vidéo de l’onglet sélectionné sont transférés après votre autorisation. N’utilisez que des contenus autorisés. <a className="text-violet-300 underline" href="/extension-privacy">Confidentialité de l’extension / Extension privacy</a>.</div>
      <section aria-labelledby="setup-title" className="overflow-hidden rounded-[26px] border border-violet-400/20 bg-gradient-to-br from-violet-500/[0.09] via-[#151521] to-[#151521]">
        <div className="border-b border-white/[0.07] px-5 py-5 sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="setup-title" className="text-xl font-semibold tracking-tight text-white">Préparer l’extension Chrome</h2>
            <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[11px] font-medium text-emerald-200">Une seule fois</span>
          </div>
          <p className="mt-2 text-sm leading-6 text-white/65">Sur votre ordinateur, connectez-vous à UGC Growth et vérifiez que l’extension est installée dans Chrome.</p>
        </div>

        <div className="grid gap-px bg-white/[0.06] sm:grid-cols-3">
          {[
            {title:"Ouvrez les extensions", description:"En haut à droite de Chrome, cliquez sur l’icône en forme de pièce de puzzle.", visual:
              <div className="flex h-[92px] items-center justify-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-[18px] border border-violet-300/25 bg-violet-500/15 text-violet-200 shadow-[0_8px_24px_rgba(124,58,237,0.12)]">
                  <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 3v2a2 2 0 1 0 4 0V3h5v5h2a2 2 0 1 1 0 4h-2v7h-5v-2a2 2 0 1 0-4 0v2H3v-6h2a2 2 0 1 0 0-4H3V3z"/></svg>
                </span>
              </div>},
            {title:"Épinglez UGC Growth", description:"Repérez UGC Growth dans la liste, puis cliquez sur la petite épingle à droite de son nom.", visual:
              <div className="flex h-[92px] items-center justify-center">
                <div className="flex w-full max-w-[234px] items-center gap-2 rounded-2xl border border-white/10 bg-[#202033] px-3 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-xs font-black text-white">UG</span>
                  <span className="flex-1 text-xs font-semibold text-white/90">UGC Growth</span>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-300/40 bg-violet-500/20 text-violet-200">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 3h6M10 3v6l-3 4v2h10v-2l-3-4V3M12 15v6"/></svg>
                  </span>
                </div>
              </div>},
            {title:"Gardez le logo UG à portée de clic", description:"Le logo violet reste dans la barre d’outils. Vous n’avez plus besoin d’ouvrir le menu des extensions.", visual:
              <div className="flex h-[92px] items-center justify-center">
                <div className="flex w-full max-w-[234px] items-center gap-2 rounded-2xl border border-white/10 bg-[#202033] p-3" aria-hidden="true">
                  <span className="h-8 flex-1 rounded-xl bg-white/[0.05]"/>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-300/30 bg-gradient-to-br from-violet-500 to-fuchsia-600 text-sm font-black text-white shadow-[0_0_16px_rgba(139,92,246,0.35)]">UG</span>
                </div>
              </div>},
          ].map((step,index) => (
            <article key={step.title} className="bg-[#171724] px-5 pb-6 pt-3 sm:px-6">
              {step.visual}
              <h3 className="flex items-start gap-2 text-sm font-semibold text-white"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-400/15 text-[11px] text-violet-200">{index+1}</span>{step.title}</h3>
              <p className="mt-2 text-sm leading-5 text-white/60">{step.description}</p>
            </article>
          ))}
        </div>
        <p className="border-t border-white/[0.07] px-5 py-4 text-xs leading-5 text-white/60 sm:px-7">
          UGC Growth n’apparaît pas dans la liste ? Contactez l’équipe de la bêta privée pour obtenir les instructions d’installation.
        </p>
      </section>

      <section aria-labelledby="usage-title" className="space-y-4">
        <div>
          <h2 id="usage-title" className="text-xl font-semibold tracking-tight text-white">Lancer une analyse</h2>
          <p className="mt-1 text-sm text-white/60">Choisissez votre vidéo et utilisez la méthode correspondant à sa plateforme.</p>
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <article className="rounded-[24px] border border-white/10 bg-white/[0.025] p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-sm font-black text-white">UG</span>
              <h3 className="font-semibold text-white">Instagram Reels et YouTube</h3>
            </div>
            <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-6 text-white/75 marker:font-semibold marker:text-violet-300">
              <li>Ouvrez une vidéo individuelle.</li>
              <li>Cliquez sur le logo <strong className="text-white">UG</strong> dans la barre Chrome. Confirmez la capture si une autorisation vous est demandée.</li>
              <li>Lorsque la fenêtre de préparation apparaît, laissez la vidéo ouverte au premier plan, sans changer de vidéo ni couper le son.</li>
            </ol>
            <div className="mt-5 rounded-xl border border-violet-400/15 bg-violet-500/[0.08] p-4">
              <p className="mb-2 text-[10px] font-medium uppercase tracking-wide text-white/50">Exemple du message d’attente</p>
              <p className="text-sm font-semibold text-violet-100">UGC Growth prépare votre vidéo</p>
              <p className="mt-1 text-xs leading-5 text-white/60">Patientez jusqu’au transfert. L’analyse démarre ensuite automatiquement lorsque la vidéo est validée.</p>
              <div aria-hidden="true" className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full w-2/5 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400"/></div>
            </div>
          </article>
          <article className="rounded-[24px] border border-white/10 bg-white/[0.025] p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-200">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 8 6 4-6 4z"/></svg>
              </span>
              <h3 className="font-semibold text-white">Meta Ads Library et TikTok Creative Center</h3>
            </div>
            <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-6 text-white/75 marker:font-semibold marker:text-violet-300">
              <li>Ouvrez la publicité à analyser sur la plateforme.</li>
              <li>Cliquez sur <strong className="text-white">Analyser avec UGC Growth</strong> près de la publicité.</li>
              <li>Si la carte demande une vérification, confirmez-la, puis laissez UGC Growth terminer l’import et l’analyse.</li>
            </ol>
            <div className="mt-5">
              <p className="mb-2 text-[10px] font-medium uppercase tracking-wide text-white/50">Bouton à repérer</p>
              <div className="inline-flex items-center gap-2 rounded-xl border border-violet-400/20 bg-gradient-to-r from-violet-700/80 to-fuchsia-700/80 px-4 py-3 text-xs font-semibold text-white" aria-hidden="true">✦ Analyser avec UGC Growth</div>
            </div>
            <p className="mt-3 text-xs leading-5 text-white/55">Pour les publications Instagram de type image, utilisez le bouton d’import sur la publication.</p>
          </article>
        </div>
        <div className="flex flex-col gap-3 rounded-2xl border border-emerald-400/15 bg-emerald-500/[0.045] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-emerald-200">Une fois l’analyse terminée</p>
            <p className="mt-1 text-xs leading-5 text-white/60">Gardez la page ouverte jusqu’à la fin du traitement, puis retrouvez vos rapports sauvegardés dans votre bibliothèque.</p>
          </div>
          <a href="/dashboard/library" className="shrink-0 rounded-xl border border-emerald-400/20 px-4 py-2.5 text-center text-xs font-semibold text-emerald-200 hover:bg-emerald-400/10">Ouvrir la bibliothèque →</a>
        </div>
      </section>

      <h2 className="text-xl font-semibold tracking-tight text-white">Ouvrir une plateforme</h2>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {platforms.map(([name, status, action, href, description]) => (
          <article key={name} className="rounded-[24px] border border-white/[0.07] bg-white/[0.025] p-5">
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-500/10 text-sm font-black text-violet-300">{name[0]}</span>
              <span className={`rounded-full border px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] ${status === "Beta" ? "border-amber-400/10 bg-amber-400/[0.07] text-amber-300" : "border-emerald-400/10 bg-emerald-400/[0.07] text-emerald-300"}`}>
                {status}
              </span>
            </div>
            <h2 className="mt-5 text-base font-semibold text-white">{name}</h2>
            <p className="mt-2 min-h-[60px] text-xs leading-5 text-white/38">{description}</p>
            <a href={href} target="_blank" rel="noreferrer" className="mt-5 inline-flex text-xs font-semibold text-violet-300 hover:text-violet-200">
              Ouvrir {action} →
            </a>
          </article>
        ))}
      </section>


    </div>
  );
}
