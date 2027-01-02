"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useRef, useState, type ReactNode } from "react";
import { designHref } from "@/lib/designReviewLinks";
import ThemeToggle from "@/components/ThemeToggle";

type IconName =
  | "home"
  | "sparkles"
  | "wand"
  | "media"
  | "campaign"
  | "agency"
  | "creator"
  | "settings"
  | "extensions"
  | "library";

type NavItem = {
  label: string;
  shortLabel?: string;
  href: string;
  icon: IconName;
};

const primaryLinks: NavItem[] = [
  { label: "Dashboard", shortLabel: "Accueil", href: "/dashboard/overview", icon: "home" },
  { label: "Analyse créative", shortLabel: "Analyser", href: "/dashboard/analyze-upload", icon: "sparkles" },
  { label: "Bibliothèque", shortLabel: "Bibliothèque", href: "/dashboard/library", icon: "library" },
  { label: "Extensions", shortLabel: "Extensions", href: "/dashboard/extensions", icon: "extensions" },
  { label: "Script Engine", shortLabel: "Scripts", href: "/dashboard/ai", icon: "wand" },
  { label: "Media Engine", shortLabel: "Media", href: "/dashboard/media", icon: "media" },
];

const workspaceLinks: NavItem[] = [
  { label: "Campagnes", href: "/dashboard/campaigns", icon: "campaign" },
  { label: "Agency", href: "/dashboard/agency", icon: "agency" },
  { label: "Creator", href: "/dashboard/creator", icon: "creator" },
];

const settingsLink: NavItem = {
  label: "Paramètres",
  shortLabel: "Réglages",
  href: "/dashboard/settings",
  icon: "settings",
};

const mobileLinks: NavItem[] = [
  { label: "Dashboard", shortLabel: "Accueil", href: "/dashboard/overview", icon: "home" },
  { label: "Analyse créative", shortLabel: "Analyser", href: "/dashboard/analyze-upload", icon: "sparkles" },
  { label: "Bibliothèque", shortLabel: "Biblio", href: "/dashboard/library", icon: "library" },
  { label: "Extensions", shortLabel: "Extensions", href: "/dashboard/extensions", icon: "extensions" },
  { label: "Script Engine", shortLabel: "Scripts", href: "/dashboard/ai", icon: "wand" },
  { label: "Media Engine", shortLabel: "Media", href: "/dashboard/media", icon: "media" },
];

function isActivePath(pathname: string, href: string) {
  if (href === "/dashboard/overview") {
    return pathname === "/dashboard" || pathname === "/dashboard/overview";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

const iconColors: Record<IconName, string> = {
  home: "#72B8FF",
  sparkles: "#51E3CC",
  library: "#FFC361",
  extensions: "#B09BFF",
  wand: "#FF98C6",
  media: "#FF877C",
  campaign: "#FFAB67",
  agency: "#60DAF5",
  creator: "#98E58D",
  settings: "#C0CDDE",
};

function NavIcon({ name, className = "h-[22px] w-[22px]", monochrome = false }: {
  name: IconName;
  className?: string;
  monochrome?: boolean;
}) {
  const paths: Record<IconName, ReactNode> = {
    home: (<>
      <path d="M3 3h7v10H3z M14 3h7v6h-7z M3 17h7v4H3z M14 13h7v8h-7z" fill="currentColor" fillOpacity="0.35" stroke="none" />
      <path d="M3 3h7v10H3z M14 13h7v8h-7z" fill="currentColor" stroke="none" />
    </>),
    sparkles: (<>
      <path d="M10 3Q11 11 19 12Q11 13 10 21Q9 13 1 12Q9 11 10 3Z" fill="currentColor" fillOpacity="1" stroke="none" />
      <path d="M19 1.8v6.4M15.8 5h6.4M19 17v4M17 19h4" />
    </>),
    library: (<>
      <path d="M2 7V5Q2 3 4 3H9L12 6H20Q22 6 22 8V18Q22 21 19 21H5Q2 21 2 18Z" fill="currentColor" fillOpacity="0.35" stroke="currentColor" />
      <path d="M2.5 10H21.5M14 16h4" />
    </>),
    extensions: (<>
      <path d="M3 5H9C7 0 16 0 14 5H20V11C25 9 25 18 20 16V21H14C16 16 7 16 9 21H3V15C8 17 8 8 3 10Z" fill="currentColor" fillOpacity="0.35" stroke="currentColor" />
      <path d="M9 5C7 0 16 0 14 5M20 11C24 9 24 18 20 16" />
    </>),
    wand: (<>
      <path d="M3 3H15L20 8V21H3Z" fill="currentColor" fillOpacity="0.35" stroke="none" />
      <path d="M7 16L8 12L17 3Q19 1 21 3T21 7L12 16L7 17ZM15 5L19 9M6 21H19" />
    </>),
    media: (<>
      <path d="M2 7Q2 4 5 4H19Q22 4 22 7V17Q22 20 19 20H5Q2 20 2 17Z" fill="currentColor" fillOpacity="0.35" stroke="none" />
      <path d="M10 8L16 12L10 16Z" fill="currentColor" />
    </>),
    campaign: (<>
      <path d="M2 9H7L17 4V18L7 14H2ZM5 14L7 21H11L9 15" fill="currentColor" fillOpacity="0.35" stroke="none" />
      <path d="M17 4V18M7 9V14M20 8Q23 11 20 14" />
    </>),
    agency: (<>
      <path d="M3 21V4L13 2V21ZM13 9H21V21H13Z" fill="currentColor" fillOpacity="0.35" stroke="none" />
      <path d="M2 21H22M7 7H9M7 11H9M7 15H9M17 12V13M17 16V17" />
    </>),
    creator: (<>
      <path d="M10 3a4 4 0 1 1 0 8a4 4 0 1 1 0-8M2 21Q2 14 10 14T18 21Z" fill="currentColor" fillOpacity="0.78" stroke="none" />
      <path d="M19 4V10M16 7H22" fill="currentColor" />
    </>),
    settings: (<>
      <path d="M2 6H22M2 12H22M2 18H22" opacity="0.55" />
      <path d="M8 6a2 2 0 1 1-4 0a2 2 0 1 1 4 0M20 12a2 2 0 1 1-4 0a2 2 0 1 1 4 0M12 18a2 2 0 1 1-4 0a2 2 0 1 1 4 0" fill="#111620" />
    </>),
  };
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-nav-icon={monochrome ? undefined : name}
      style={{ color: monochrome ? "currentColor" : iconColors[name] }}
      stroke="currentColor" strokeWidth={1.85} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}

function DesktopLink({
  item,
  pathname,
  previewOnly = false,
}: {
  item: NavItem;
  pathname: string;
  previewOnly?: boolean;
}) {
  const active = isActivePath(pathname, item.href);

  return (
    <Link
      href={designHref(item.href, previewOnly)}
      aria-current={active ? "page" : undefined}
      className={`group relative flex items-center gap-3 rounded-2xl px-3.5 py-[clamp(2px,calc(2vh_-_10px),8px)] text-sm font-medium transition-all duration-200 ${
        active
          ? "bg-white/[0.09] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)]"
          : "text-white/80 hover:bg-white/[0.045] hover:text-white/90"
      }`}
    >
      {active && <span className="absolute left-0 h-6 w-[3px] rounded-r-full"
        style={{ backgroundColor: iconColors[item.icon] }} />}
      <span className="flex size-[clamp(30px,5vh,36px)] shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: iconColors[item.icon] + (active ? "30" : "19") }}>
        <NavIcon name={item.icon} />
      </span>
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

export default function Sidebar({ userEmail = "", previewPath }: { userEmail?: string; previewPath?: string }) {
  const currentPath = usePathname();
  const pathname = previewPath || currentPath;
  const router = useRouter();
  const previewOnly = Boolean(previewPath);
  const moreDialog = useRef<HTMLDialogElement>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const extraLinks = [...mobileLinks.slice(4), ...workspaceLinks, settingsLink];
  function openMore() { moreDialog.current?.showModal(); setMoreOpen(true); }
  function closeMore() { moreDialog.current?.close(); setMoreOpen(false); }

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <>
      <aside className="ugc-sidebar sticky top-0 hidden h-screen w-[272px] shrink-0 border-r border-white/[0.07] bg-[#09090f]/95 px-4 py-2 [@media(min-height:900px)]:py-5 backdrop-blur-xl lg:flex lg:flex-col">
        <Link href={designHref("/dashboard/overview", previewOnly)} className="mb-2 [@media(min-height:900px)]:mb-6 flex items-center gap-3 px-2">
          <span className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-violet-500 via-purple-600 to-fuchsia-600 shadow-[0_10px_35px_rgba(124,58,237,0.32)]">
            <span aria-hidden="true" className="ugc-logo-overlay absolute inset-[1px] rounded-[15px] bg-white/[0.08]" />
            <span className="relative text-sm font-black tracking-tight text-white">UG</span>
          </span>

          <span className="min-w-0">
            <span className="block truncate text-[15px] font-semibold tracking-[-0.02em] text-white">
              UGC Growth
            </span>
            <span className="mt-0.5 block text-[11px] font-medium uppercase tracking-[0.16em] text-violet-300/70">
              Creative OS
            </span>
          </span>
        </Link>

        <Link
          href={designHref("/dashboard/analyze-upload", previewOnly)}
          className="mb-2 [@media(min-height:900px)]:mb-5 flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-2.5 [@media(min-height:900px)]:py-3.5 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(109,40,217,0.24)] transition hover:-translate-y-0.5 hover:from-violet-500 hover:to-fuchsia-500"
        >
          <NavIcon name="sparkles" monochrome className="h-[17px] w-[17px]" />
          Nouvelle analyse
        </Link>

        <div className="min-h-0 flex-1 overflow-y-auto pr-1 [scrollbar-width:thin]">
          <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-[0.19em] text-white/55">
            Intelligence
          </p>

          <nav className="space-y-0.5">
            {primaryLinks.map((item) => (
              <DesktopLink key={item.href} item={item} pathname={pathname} previewOnly={previewOnly} />
            ))}
          </nav>

          <div className="my-1.5 [@media(min-height:800px)]:my-3 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />

          <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-[0.19em] text-white/55">
            Workspace
          </p>

          <nav className="space-y-0.5">
            {workspaceLinks.map((item) => (
              <DesktopLink key={item.href} item={item} pathname={pathname} previewOnly={previewOnly} />
            ))}
          </nav>
        </div>

        <div className="mt-1.5 border-t border-white/[0.07] pt-1.5">
          <DesktopLink item={settingsLink} pathname={pathname} previewOnly={previewOnly} />
          <div className="mt-2 px-2"><ThemeToggle /></div>

          <div className="mt-1 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-3 py-1.5">
            <p className="truncate text-[11px] text-white/45">
              {userEmail || "Compte UGC Growth"}
            </p>
            {!previewPath && <button
              type="button"
              onClick={signOut}
              className="mt-0.5 block text-[11px] font-semibold text-violet-300/75 transition hover:text-violet-200"
            >
              Se déconnecter
            </button>}
          </div>

          <div className="mt-3 hidden [@media(min-height:1000px)]:block rounded-2xl border border-violet-400/10 bg-gradient-to-br from-violet-500/[0.08] to-fuchsia-500/[0.03] p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-white/65">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_9px_rgba(52,211,153,0.75)]" />
              Intelligence Engine
            </div>
            <p className="mt-1.5 text-[11px] leading-4 text-white/30">
              Analyse, psychologie et génération réunies.
            </p>
          </div>
        </div>
      </aside>

      <div className="ugc-mobile-header pointer-events-none fixed inset-x-0 top-0 z-40 flex h-[68px] items-center justify-between border-b border-white/[0.07] bg-[#09090f]/85 px-4 backdrop-blur-2xl lg:hidden">
        <Link href={designHref("/dashboard/overview", previewOnly)} className="pointer-events-auto flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-br from-violet-500 to-fuchsia-600 text-xs font-black text-white shadow-[0_8px_25px_rgba(124,58,237,0.3)]">
            UG
          </span>

          <span>
            <span className="block text-sm font-semibold tracking-[-0.02em] text-white">
              UGC Growth
            </span>
            <span className="block text-[9px] font-medium uppercase tracking-[0.16em] text-violet-300/60">
              Creative OS
            </span>
          </span>
        </Link>

        <div className="pointer-events-auto flex shrink-0 items-center gap-2">
          <ThemeToggle compact />
          {!previewPath && <button
            type="button"
            onClick={signOut}
            aria-label="Se déconnecter"
            className="flex h-10 w-10 items-center justify-center rounded-[14px] border border-white/[0.08] bg-white/[0.035] text-sm text-white/45"
          >
            ⎋
          </button>}
          <Link
            href={designHref("/dashboard/analyze-upload", previewOnly)}
            aria-label="Nouvelle analyse"
            className="flex h-10 w-10 items-center justify-center rounded-[14px] border border-violet-300/20 bg-violet-500/15 text-violet-200 shadow-[0_8px_25px_rgba(109,40,217,0.18)]"
          >
            <NavIcon name="sparkles" monochrome className="h-[18px] w-[18px]" />
          </Link>
        </div>
      </div>

      <nav aria-label="Navigation principale" className="ugc-mobile-nav fixed inset-x-3 bottom-3 z-50 grid grid-cols-5 rounded-[24px] border border-white/[0.09] bg-[#0d0d16]/92 p-1.5 shadow-[0_18px_60px_rgba(0,0,0,0.55)] backdrop-blur-2xl lg:hidden">
        {mobileLinks.slice(0,4).map((item) => {
          const active = isActivePath(pathname, item.href);

          return (
            <Link
              key={item.href}
              href={designHref(item.href, previewOnly)}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-[18px] px-1 py-2 text-[10px] font-medium transition ${
                active ? "bg-white/[0.08] text-white" : "text-white/75"
              }`}
            >
              {active ? (
                <span className="absolute top-1 h-0.5 w-5 rounded-full" style={{ backgroundColor: iconColors[item.icon] }} />
              ) : null}

              <NavIcon name={item.icon} className="h-[21px] w-[21px]" />
              <span className="max-w-full truncate">{item.shortLabel || item.label}</span>
            </Link>
          );
        })}
        <button type="button" onClick={openMore} aria-label="Plus de fonctionnalités" aria-haspopup="dialog" aria-expanded={moreOpen} aria-controls="ugc-mobile-more" className="ugc-more-button relative flex min-h-[54px] min-w-0 flex-col items-center justify-center gap-1 rounded-[18px] px-1 py-2 text-[10px] font-medium text-white/75">
          <span aria-hidden="true" className="text-xl font-bold leading-[21px]">•••</span><span>Plus</span>
        </button>
      </nav>
      <dialog id="ugc-mobile-more" ref={moreDialog} onClose={() => setMoreOpen(false)} aria-labelledby="more-title" className="ugc-dialog ugc-more-dialog fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-3xl border border-white/10 bg-[#151522] p-5 pb-[calc(20px+env(safe-area-inset-bottom))] text-white lg:hidden">
        <header className="mb-3 flex items-center justify-between gap-3"><h2 id="more-title" className="text-lg font-bold">Votre espace de travail</h2><button type="button" onClick={closeMore} autoFocus aria-label="Fermer le menu" className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 text-2xl">×</button></header>
        <nav aria-label="Autres fonctionnalités" className="space-y-2">{extraLinks.map(item => <Link key={item.href} href={designHref(item.href, previewOnly)} onClick={closeMore} aria-current={isActivePath(pathname,item.href) ? "page" : undefined} className="flex min-h-12 items-center gap-3 rounded-xl border border-white/10 px-3 py-2.5 text-sm font-medium text-white/80"><NavIcon name={item.icon}/>{item.label}</Link>)}</nav>
        <div className="mt-4"><ThemeToggle/></div>
      </dialog>
    </>
  );
}
