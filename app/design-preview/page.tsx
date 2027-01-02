import { notFound } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import Sidebar from "@/components/Sidebar";
import ExtensionsPage from "@/app/dashboard/extensions/page";
import OverviewView from "@/app/dashboard/overview/OverviewView";
import AnalyzeUploadView from "@/app/dashboard/analyze-upload/AnalyzeUploadView";
export const metadata = { title: "UGC Growth — Aperçu UX" };
export default async function DesignPreview({searchParams}: {searchParams:Promise<{screen?:string;section?:string}>}) {
  if (process.env.VERCEL_ENV !== "preview") notFound();
  const {screen="overview",section}=await searchParams;
  const path = screen==="import" ? "/dashboard/analyze-upload" : screen==="extensions" ? "/dashboard/extensions" : screen==="restricted" ? (section||"/dashboard/settings") : "/dashboard/overview";
  return <div className="ugc-dashboard-shell relative min-h-screen bg-[#08080d] text-white">
    <div className="relative flex min-h-screen">
      <Sidebar userEmail="Aperçu UX — hors données client" previewPath={path}/>
      <main className="ugc-dashboard-main min-w-0 flex-1 px-4 pb-28 pt-[88px] sm:px-6 lg:px-8 lg:pb-10 lg:pt-8 xl:px-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-3 text-xs leading-5 text-white/65"><span>Aperçu UX · Aucun compte ni donnée client ; les analyses ne sont pas exécutées.</span><Link href="/" className="font-semibold text-violet-300 underline">Page d’accueil</Link></div>
        {screen==="extensions" ? <ExtensionsPage/> : screen==="import" ? <Suspense fallback={<p>Chargement du formulaire…</p>}><AnalyzeUploadView previewOnly/></Suspense> : screen==="restricted" ? <section className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-6"><h1 className="text-2xl font-bold">Écran nécessitant un compte</h1><p className="text-sm text-white/70">Cet espace n’est pas chargé dans la préproduction de design. Aucun accès aux données personnelles ni aux services payants n’a été activé.</p><Link className="inline-flex min-h-11 items-center text-violet-300 underline" href="/design-preview?screen=overview">Revenir au tableau de bord</Link></section> : <OverviewView previewOnly recentCreatives={[]}/>}
      </main>
    </div>
  </div>;
}
