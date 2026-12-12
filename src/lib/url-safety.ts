const SAFE_PROTOCOLS = new Set(["https:", "http:", "mailto:", "tel:"]);
const SAFE_DATA_IMAGE_REGEX = /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export function getSafeHref(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (!SAFE_PROTOCOLS.has(parsed.protocol)) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

export function isSafeUrlOrEmpty(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  return getSafeHref(trimmed) !== null;
}

export function isSafeAvatarUrlOrEmpty(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  if (SAFE_DATA_IMAGE_REGEX.test(trimmed)) return true;
  const href = getSafeHref(trimmed);
  return href !== null && (href.startsWith("https://") || href.startsWith("http://"));
}
