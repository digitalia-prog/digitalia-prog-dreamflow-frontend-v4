import Link from "next/link";

export default function ScriptModeSwitch({mode}:{mode:"agency"|"creator"}){
 return <section aria-label="Choisir le mode de scripts" className="mb-5 rounded-2xl border border-white/10 bg-white/5 p-4">
  <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-bold">Scripts créatifs</h2>{mode==="creator"&&<Link href="/dashboard/creator" className="text-xs font-semibold text-violet-300 underline">Historique local</Link>}</div>
  <div className="mt-3 grid grid-cols-2 gap-2">
    {([{key:"creator",label:"Creator · 4 scripts",href:"/dashboard/creator/engine"},{key:"agency",label:"Agency · 10 scripts",href:"/dashboard/ai"}] as const).map(x=><Link key={x.key} aria-current={mode===x.key?"page":undefined} href={x.href} className={`inline-flex min-h-11 items-center justify-center rounded-xl border px-3 py-2 text-center text-sm font-semibold ${mode===x.key?"border-violet-500 bg-violet-600 text-white":"border-white/15 bg-white/5 text-white/80 hover:bg-white/10"}`}>{x.label}</Link>)}
  </div><p className="mt-2 text-xs text-white/60">Enregistrez le résultat dans la bibliothèque avant de changer de mode.</p>
 </section>;
}
