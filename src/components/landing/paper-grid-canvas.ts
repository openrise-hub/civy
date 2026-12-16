export const GRID_TILE_SIZE = 48;

const EASTER_GLYPHS = [
  "A4",
  "ATS",
  "PDF",
  "CV",
  "+",
  "1:1",
  "059669",
  "210x297",
] as const;

export interface GridCellState {
  col: number;
  row: number;
  heat: number;
  pulse: number;
}

export function getCellEasterGlyph(col: number, row: number): string | null {
  const hash = Math.abs(col * 73 + row * 137 + col * row * 17);
  if (hash % 17 !== 0) return null;
  const idx = hash % EASTER_GLYPHS.length;
  return EASTER_GLYPHS[idx] ?? null;
}

export function igniteGridCell(
  cells: Map<string, GridCellState>,
  col: number,
  row: number,
  heat: number,
  pulse: number,
): void {
  const key = `${String(col)}:${String(row)}`;
  const existing = cells.get(key);
  if (existing) {
    existing.heat = Math.max(existing.heat, heat);
    existing.pulse = Math.max(existing.pulse, pulse);
    return;
  }
  cells.set(key, { col, row, heat, pulse });
}

const RIPPLE_WEIGHTS = [1, 0.72, 0.45] as const;

export function igniteGridRipple(
  cells: Map<string, GridCellState>,
  centerCol: number,
  centerRow: number,
): void {
  for (let dc = -1; dc <= 1; dc += 1) {
    for (let dr = -1; dr <= 1; dr += 1) {
      const dist = Math.abs(dc) + Math.abs(dr);
      const strength = RIPPLE_WEIGHTS[dist] ?? 0.45;
      igniteGridCell(cells, centerCol + dc, centerRow + dr, strength, strength);
    }
  }
}

export function decayGridCells(cells: Map<string, GridCellState>): boolean {
  let hasActive = false;
  for (const [key, cell] of cells.entries()) {
    cell.heat *= 0.92;
    cell.pulse *= 0.9;
    if (cell.heat < 0.025 && cell.pulse < 0.025) {
      cells.delete(key);
    } else {
      hasActive = true;
    }
  }
  return hasActive;
}

interface DrawGridOptions {
  tileSize?: number;
  lineColor?: string;
}

function drawStaticLines(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: { tileSize: number; lineColor: string },
): void {
  ctx.strokeStyle = options.lineColor;
  ctx.lineWidth = 1;
  ctx.beginPath();

  for (let x = 0; x <= width; x += options.tileSize) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, height);
  }
  for (let y = 0; y <= height; y += options.tileSize) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(width, y + 0.5);
  }
  ctx.stroke();
}

export function drawPaperGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cells: Map<string, GridCellState>,
  options?: DrawGridOptions,
): void {
  const tileSize = options?.tileSize ?? GRID_TILE_SIZE;
  const lineColor = options?.lineColor ?? "rgba(11, 18, 21, 0.036)";
  ctx.clearRect(0, 0, width, height);
  drawStaticLines(ctx, width, height, { tileSize, lineColor });

  const fontSize = tileSize < 36 ? 8 : 10;
  ctx.font = `600 ${String(fontSize)}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (const cell of cells.values()) {
    const x = cell.col * tileSize;
    const y = cell.row * tileSize;
    const alpha = Math.min(1, cell.heat + cell.pulse * 0.4);

    ctx.fillStyle = `rgba(5, 150, 105, ${(alpha * 0.095).toFixed(3)})`;
    ctx.fillRect(x + 1, y + 1, tileSize - 2, tileSize - 2);

    ctx.strokeStyle = `rgba(5, 150, 105, ${(alpha * 0.36).toFixed(3)})`;
    ctx.strokeRect(x + 1.5, y + 1.5, tileSize - 3, tileSize - 3);

    const glyph = getCellEasterGlyph(cell.col, cell.row);
    if (glyph) {
      ctx.fillStyle = `rgba(5, 150, 105, ${(alpha * 0.88).toFixed(3)})`;
      ctx.fillText(glyph, x + tileSize / 2, y + tileSize / 2);
    }
  }
}
