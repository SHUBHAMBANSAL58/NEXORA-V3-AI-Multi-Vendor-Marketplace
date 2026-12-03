const SAFE_RASTER_DATA_URI_RE = /^data:image\/(?:png|jpeg|jpg|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/i;
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;

export function isSafeImageUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || CONTROL_CHAR_RE.test(trimmed)) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return true;
  return SAFE_RASTER_DATA_URI_RE.test(trimmed);
}

export function buildProductImageCandidates(
  primaryUrl?: string | null,
  fallbackUrls?: ReadonlyArray<string | null | undefined>
): string[] {
  const seen = new Set<string>();
  const candidates: string[] = [];

  const appendIfValid = (raw?: string | null) => {
    if (!isSafeImageUrl(raw)) return;
    const normalized = raw!.trim();
    if (!seen.has(normalized)) {
      seen.add(normalized);
      candidates.push(normalized);
    }
  };

  appendIfValid(primaryUrl);
  if (fallbackUrls) {
    for (const url of fallbackUrls) {
      appendIfValid(url);
    }
  }

  return candidates;
}
