// Design review uses public, presentation-only routes. The production paths are unchanged.
export function designHref(href: string, previewOnly = false) {
  if (!previewOnly || !href.startsWith("/dashboard")) return href;
  const [path,query] = href.split("?");
  const params = new URLSearchParams(query);
  if (path === "/dashboard" || path === "/dashboard/overview") return "/design-preview?screen=overview";
  if (path === "/dashboard/extensions") return "/design-preview?screen=extensions";
  if (path === "/dashboard/analyze-upload") {
    const mode = params.get("mode") || "";
    return "/design-preview?screen=import" + (mode ? "&mode=" + encodeURIComponent(mode) : "");
  }
  return "/design-preview?screen=restricted&section=" + encodeURIComponent(path);
}
