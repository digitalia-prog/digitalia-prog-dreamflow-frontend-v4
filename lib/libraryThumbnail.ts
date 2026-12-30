// Une seule petite image JPEG, jamais une vidéo ni un document HTML/SVG.
export function safeThumbnailDataUrl(value: unknown): string {
  return typeof value === "string" && value.length <= 48000 &&
    /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value) ? value : "";
}
