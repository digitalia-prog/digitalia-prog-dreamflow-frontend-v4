"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {useCreativeLibrary} from "@/lib/useCreativeLibrary";
import LegacyLibraryImport from "@/components/LegacyLibraryImport";
import {safeSourceUrl} from "@/lib/recentCreatives";
import {CreativePreview,platformName} from "@/components/LibraryCreativePreview";

function formatDate(value: string) {
  if (!value) return "Récemment";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Récemment";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export default function CreativeLibraryPage() {
  const {creatives, loading, error, refresh} = useCreativeLibrary();
  const [query, setQuery] = useState("");
  const [platform, setPlatform] = useState("all");

  const platforms = useMemo(() => {
    const values = Array.from(
      new Set(creatives.map((creative) => platformName(creative.platform)))
    );
    return values.sort((a, b) => a.localeCompare(b));
  }, [creatives]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return creatives.filter((creative) => {
      const creativePlatform = platformName(creative.platform);
      const platformMatch = platform === "all" || creativePlatform === platform;
      if (!platformMatch) return false;

      if (!normalized) return true;

      return [
        creative.advertiserName,
        creative.adText,
        creativePlatform,
        creative.creativeType,
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalized);
    });
  }, [creatives, platform, query]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <LegacyLibraryImport />
      {loading && <p role="status">Chargement de votre bibliothèque…</p>}
      {error && <p role="alert" className="text-amber-200">{error} <button onClick={() => void refresh()} className="underline">Réessayer</button></p>}
      <header className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/15 bg-violet-500/[0.08] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-300">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-400 shadow-[0_0_10px_rgba(139,92,246,0.85)]" />
              Creative Library
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.025] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-white/35">
              {creatives.length} créa{creatives.length > 1 ? "s" : ""}
            </span>
          </div>

          <h1 className="text-3xl font-bold tracking-[-0.035em] text-white md:text-4xl">
            Bibliothèque créative
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/45 md:text-[15px]">
            Retrouvez vos analyses, scripts et créations Media sauvegardés dans votre compte.
          </p>
        </div>

        <Link
          href="/dashboard/analyze-upload"
          className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-3 text-sm font-semibold text-white shadow-[0_14px_35px_rgba(109,40,217,0.24)] transition hover:-translate-y-0.5 hover:from-violet-500 hover:to-fuchsia-500"
        >
          <span className="text-lg leading-none">+</span>
          Nouvelle analyse
        </Link>
      </header>

      <section className="rounded-[24px] border border-white/[0.07] bg-white/[0.02] p-4">
        <div className="grid gap-3 lg:grid-cols-[1fr_auto]">
          <label className="relative block">
            <span className="sr-only">Rechercher</span>
            <svg
              viewBox="0 0 24 24"
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/25"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="6" />
              <path d="m16 16 4 4" />
            </svg>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher un annonceur, une plateforme, un texte..."
              className="h-12 w-full rounded-2xl border border-white/[0.07] bg-black/[0.14] pl-11 pr-4 text-sm text-white/80 outline-none placeholder:text-white/25 focus:border-violet-400/30"
            />
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPlatform("all")}
              className={`rounded-2xl border px-4 py-3 text-xs font-semibold transition ${
                platform === "all"
                  ? "border-violet-400/20 bg-violet-500/[0.12] text-violet-200"
                  : "border-white/[0.06] bg-black/[0.12] text-white/35 hover:text-white/65"
              }`}
            >
              Toutes
            </button>
            {platforms.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setPlatform(item)}
                className={`rounded-2xl border px-4 py-3 text-xs font-semibold transition ${
                  platform === item
                    ? "border-violet-400/20 bg-violet-500/[0.12] text-violet-200"
                    : "border-white/[0.06] bg-black/[0.12] text-white/35 hover:text-white/65"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </section>

      {filtered.length > 0 ? (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((creative) => {
            const href = `/dashboard/library/${creative.id}`;
            const source = safeSourceUrl(creative.sourceUrl);
            return (
              <article
                key={`${creative.id}-${creative.savedAt}`}
                className="group overflow-hidden rounded-[22px] border border-white/[0.07] bg-white/[0.025] transition duration-200 hover:-translate-y-0.5 hover:border-violet-400/20 hover:bg-white/[0.04]"
              >
                <Link href={href} aria-label={`Ouvrir ${creative.advertiserName || "la création"}`} className="block aspect-[16/10] overflow-hidden bg-[#0d0d15]">
                  <CreativePreview creative={creative} />
                </Link>

                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-semibold text-white/85">
                        <Link href={href} className="hover:text-violet-200">{creative.advertiserName || "Créative analysée"}</Link>
                      </h2>
                      <p className="mt-1 line-clamp-2 min-h-8 text-[11px] leading-4 text-white/30">
                        {creative.adText || "Analyse Creative Intelligence disponible"}
                      </p>
                    </div>

                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-white/[0.055] pt-3">
                    <span className="inline-flex items-center gap-1.5 text-[9px] font-medium uppercase tracking-[0.12em] text-emerald-300/65">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      {creative.kind === "legacy" ? "Fiche importée" : creative.kind === "scripts" ? "Scripts" : creative.kind === "media" ? "Media" : "Analysée"}
                    </span>
                    <span className="text-[10px] text-white/50">
                      {formatDate(creative.savedAt || creative.capturedAt)}
                    </span>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Link href={href} className="flex-1 rounded-xl border border-violet-400/20 bg-violet-500/10 px-3 py-2.5 text-center text-xs font-semibold text-violet-200 transition hover:bg-violet-500/20">
                      {creative.kind === "analysis" ? "Voir l’analyse" : "Ouvrir la fiche"}
                    </Link>
                    {source && <a href={source} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-white/10 px-3 py-2.5 text-xs font-medium text-white/65 transition hover:bg-white/10 hover:text-white">Source ↗</a>}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : !loading && !error ? (
        <section className="rounded-[28px] border border-dashed border-white/[0.08] bg-white/[0.015] px-6 py-16 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/10 bg-violet-500/[0.07] text-xl text-violet-300">
            ✦
          </span>
          <h2 className="mt-4 text-lg font-semibold text-white/80">
            {creatives.length === 0
              ? "Votre bibliothèque est encore vide"
              : "Aucune créative ne correspond à ce filtre"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-white/35">
            {creatives.length === 0
              ? "Lancez une analyse ou une génération : son résultat sera enregistré ici."
              : "Essayez une autre plateforme ou effacez votre recherche."}
          </p>
          {creatives.length === 0 ? (
            <Link
              href="/dashboard/extensions"
              className="mt-5 inline-flex rounded-2xl border border-violet-400/15 bg-violet-500/[0.08] px-4 py-2.5 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/[0.14]"
            >
              Ouvrir Extensions
            </Link>
          ) : null}
        </section>
      ) : null}

      <p className="pb-2 text-[10px] leading-5 text-white/20">
        Vos rapports et les miniatures disponibles sont enregistrés dans votre compte. Les fichiers vidéo originaux ne sont pas archivés.
      </p>
    </div>
  );
}
