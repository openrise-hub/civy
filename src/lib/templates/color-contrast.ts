export interface TagChipSurface {
  backgroundColor: string;
  borderColor?: string;
}

function linearizeChannel(channel255: number): number {
  const srgb = channel255 / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, "");
  if (clean.length === 3 && /^[0-9a-fA-F]{3}$/.test(clean)) {
    const r = Number.parseInt(clean.charAt(0) + clean.charAt(0), 16);
    const g = Number.parseInt(clean.charAt(1) + clean.charAt(1), 16);
    const b = Number.parseInt(clean.charAt(2) + clean.charAt(2), 16);
    return [r, g, b];
  }
  if (clean.length >= 6 && /^[0-9a-fA-F]{6}/.test(clean)) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    return [r, g, b];
  }
  return null;
}

export function isLightHexColor(hex: string): boolean {
  const rgb = parseHexRgb(hex);
  if (!rgb) return false;
  const r = linearizeChannel(rgb[0]);
  const g = linearizeChannel(rgb[1]);
  const b = linearizeChannel(rgb[2]);
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.45;
}

export function resolveTagChipSurface(bodyColor: string): TagChipSurface {
  if (isLightHexColor(bodyColor)) {
    return {
      backgroundColor: "#ffffff24",
      borderColor: "#ffffff33",
    };
  }
  return { backgroundColor: "#e5e7eb" };
}
