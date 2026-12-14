import {
  getSurfaceAdaptiveContrast,
  hslToRgb,
  passesAllSurfaces,
  rgbToHex,
} from "@/lib/color-contrast-engine";

export const PLANE_WIDTH = 160;
export const PLANE_HEIGHT = 108;

export type ContrastPickerMode = "foreground" | "surface";

function pixelPasses(
  hex: string,
  surfaces: readonly string[],
  minRatio: number,
  mode: ContrastPickerMode,
): boolean {
  return mode === "surface"
    ? getSurfaceAdaptiveContrast(hex) >= minRatio
    : passesAllSurfaces(hex, surfaces, minRatio);
}

function isContourPixel(grid: Uint8Array, x: number, y: number): boolean {
  if (grid[y * PLANE_WIDTH + x] === 0) return false;
  if (x > 0 && grid[y * PLANE_WIDTH + (x - 1)] === 0) return true;
  if (x < PLANE_WIDTH - 1 && grid[y * PLANE_WIDTH + (x + 1)] === 0) return true;
  if (y > 0 && grid[(y - 1) * PLANE_WIDTH + x] === 0) return true;
  if (y < PLANE_HEIGHT - 1 && grid[(y + 1) * PLANE_WIDTH + x] === 0) return true;
  return false;
}

function writeBlockedPixel(
  data: Uint8ClampedArray,
  offset: number,
  x: number,
  y: number,
  rgb: readonly [number, number, number],
): void {
  const isHatch = (x + y) % 7 < 2;
  const mix = isHatch ? 0.25 : 0.42;
  const base = isHatch ? 210 : 242;
  data[offset] = Math.round(rgb[0] * mix + base * (1 - mix));
  data[offset + 1] = Math.round(rgb[1] * mix + base * (1 - mix));
  data[offset + 2] = Math.round(rgb[2] * mix + base * (1 - mix));
  data[offset + 3] = 255;
}

function writeSolidPixel(
  data: Uint8ClampedArray,
  offset: number,
  rgb: readonly [number, number, number],
  isContour: boolean,
): void {
  if (isContour) {
    const lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    const borderVal = lum > 128 ? 18 : 248;
    data[offset] = borderVal;
    data[offset + 1] = borderVal;
    data[offset + 2] = borderVal;
    data[offset + 3] = 255;
    return;
  }
  data[offset] = rgb[0];
  data[offset + 1] = rgb[1];
  data[offset + 2] = rgb[2];
  data[offset + 3] = 255;
}

export function drawContrastPlane(
  ctx: CanvasRenderingContext2D,
  hue: number,
  surfaces: readonly string[],
  minRatio: number,
  mode: ContrastPickerMode,
): void {
  const total = PLANE_WIDTH * PLANE_HEIGHT;
  const grid = new Uint8Array(total);
  const rgbBuf = new Uint8ClampedArray(total * 3);

  for (let y = 0; y < PLANE_HEIGHT; y += 1) {
    const l = 1 - y / (PLANE_HEIGHT - 1);
    for (let x = 0; x < PLANE_WIDTH; x += 1) {
      const s = x / (PLANE_WIDTH - 1);
      const [r, g, b] = hslToRgb(hue, s, l);
      const idx = y * PLANE_WIDTH + x;
      rgbBuf[idx * 3] = r;
      rgbBuf[idx * 3 + 1] = g;
      rgbBuf[idx * 3 + 2] = b;
      grid[idx] = pixelPasses(rgbToHex(r, g, b), surfaces, minRatio, mode) ? 1 : 0;
    }
  }

  const image = ctx.createImageData(PLANE_WIDTH, PLANE_HEIGHT);
  for (let y = 0; y < PLANE_HEIGHT; y += 1) {
    for (let x = 0; x < PLANE_WIDTH; x += 1) {
      const idx = y * PLANE_WIDTH + x;
      const rgb: [number, number, number] = [
        rgbBuf[idx * 3] ?? 0,
        rgbBuf[idx * 3 + 1] ?? 0,
        rgbBuf[idx * 3 + 2] ?? 0,
      ];
      if (grid[idx] === 0) writeBlockedPixel(image.data, idx * 4, x, y, rgb);
      else writeSolidPixel(image.data, idx * 4, rgb, isContourPixel(grid, x, y));
    }
  }
  ctx.putImageData(image, 0, 0);
}
