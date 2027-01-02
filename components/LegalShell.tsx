import Link from "next/link";
import type { ReactNode } from "react";
export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="space-y-3 border-t border-white/10 pt-5"><h2 className="text-lg font-semibold text-violet-200">{title}</h2><div className="space-y-3 text-sm leading-7 text-white/80">{children}</div></section>;
}
export default function LegalShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return <main className="min-h-screen bg-[#08080d] px-5 py-12 text-white"><article className="mx-auto max-w-3xl space-y-7">
    <Link href="/" className="text-sm text-violet-300 hover:text-white">← UGC Growth</Link>
    <header><h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1><p className="mt-3 text-sm leading-6 text-white/60">{subtitle}</p></header>
    {children}
  </article></main>;
}
