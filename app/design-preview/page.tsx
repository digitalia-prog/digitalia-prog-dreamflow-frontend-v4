import { notFound } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import ExtensionsPage from "@/app/dashboard/extensions/page";
export const metadata = { title: "UGC Growth — Aperçu du design" };
export default function DesignPreview() {
  // Review only: no dashboard authorization bypass, no account data, no production route.
  if (process.env.VERCEL_ENV !== "preview") notFound();
  return <div className="ugc-dashboard-shell relative min-h-screen bg-[#08080d] text-white">
    <div className="relative flex min-h-screen">
      <Sidebar userEmail="Aperçu du design" previewPath="/dashboard/extensions" />
      <main className="ugc-dashboard-main min-w-0 flex-1 px-4 pb-28 pt-[88px] sm:px-6 lg:px-8 lg:pb-10 lg:pt-8 xl:px-10"><ExtensionsPage /></main>
    </div>
  </div>;
}
