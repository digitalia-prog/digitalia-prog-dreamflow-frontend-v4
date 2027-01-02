"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMediaConsent } from "./ConsentProvider";
export default function LegalFooter({ dashboard = false }: { dashboard?: boolean }) {
  const pathname = usePathname();
  const { openPreferences } = useMediaConsent();
  if (!dashboard && pathname?.startsWith("/dashboard")) return null;
  return <footer className="border-t border-white/10 bg-[#08080d] px-5 py-6 text-xs text-white/65">
    <nav aria-label="Informations légales et confidentialité" className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-5 gap-y-3">
      <Link className="hover:text-white" href="/legal">Mentions légales / Legal</Link>
      <Link className="hover:text-white" href="/privacy">Confidentialité / Privacy</Link>
      <Link className="hover:text-white" href="/terms">CGU / Terms</Link>
      <Link className="hover:text-white" href="/extension-privacy">Extension Chrome</Link>
      <Link className="hover:text-white" href="/cookies">Cookies</Link>
      <button type="button" className="underline underline-offset-4 hover:text-white" onClick={openPreferences}>Gérer mes choix / Manage choices</button>
    </nav>
  </footer>;
}
