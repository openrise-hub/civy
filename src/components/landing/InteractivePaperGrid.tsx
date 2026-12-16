"use client";

import type React from "react";
import { useEffect, useRef } from "react";
import {
  decayGridCells,
  drawPaperGrid,
  getCellEasterGlyph,
  GRID_TILE_SIZE,
  type GridCellState,
  igniteGridCell,
  igniteGridRipple,
} from "./paper-grid-canvas";

export interface GridCellClickInfo {
  col: number;
  row: number;
  glyph: string | null;
}

interface InteractivePaperGridProps {
  tileSize?: number;
  lineColor?: string;
  ignoreInsideSelector?: string;
  onCellClick?: (info: GridCellClickInfo) => void;
}

function isIgnoredPointerTarget(target: EventTarget | null, selector?: string): boolean {
  if (!selector || !(target instanceof Element)) return false;
  return Boolean(target.closest(selector));
}

function resolveGridCoords(
  e: PointerEvent,
  parent: HTMLElement,
  tileSize: number,
): { col: number; row: number } | null {
  const rect = parent.getBoundingClientRect();
  if (
    e.clientX < rect.left ||
    e.clientX > rect.right ||
    e.clientY < rect.top ||
    e.clientY > rect.bottom
  ) {
    return null;
  }
  return {
    col: Math.floor((e.clientX - rect.left) / tileSize),
    row: Math.floor((e.clientY - rect.top) / tileSize),
  };
}

function syncCanvasDimensions(
  canvas: HTMLCanvasElement,
  parent: HTMLElement,
  ctx: CanvasRenderingContext2D,
): { width: number; height: number } {
  const width = parent.clientWidth || 1200;
  const height = parent.clientHeight || 1600;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { width, height };
}

function usePaperGridLoop(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  onCellClickRef: React.RefObject<((info: GridCellClickInfo) => void) | undefined>,
  tileSize: number,
  lineColor: string,
  ignoreInsideSelector?: string,
): void {
  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cells = new Map<string, GridCellState>();
    let rafId = 0;

    const renderFrame = (): void => {
      rafId = 0;
      const width = parent.clientWidth || 1200;
      const height = parent.clientHeight || 1600;
      drawPaperGrid(ctx, width, height, cells, { tileSize, lineColor });
      if (decayGridCells(cells)) rafId = window.requestAnimationFrame(renderFrame);
    };

    const scheduleRender = (): void => {
      if (rafId === 0) rafId = window.requestAnimationFrame(renderFrame);
    };

    const initial = syncCanvasDimensions(canvas, parent, ctx);
    drawPaperGrid(ctx, initial.width, initial.height, cells, { tileSize, lineColor });

    const onResize = (): void => {
      const next = syncCanvasDimensions(canvas, parent, ctx);
      drawPaperGrid(ctx, next.width, next.height, cells, { tileSize, lineColor });
    };

    const onMove = (e: PointerEvent): void => {
      if (reducedMotion) return;
      const coords = resolveGridCoords(e, parent, tileSize);
      if (!coords) return;
      igniteGridCell(cells, coords.col, coords.row, 1, 0);
      igniteGridCell(cells, coords.col + 1, coords.row, 0.3, 0);
      igniteGridCell(cells, coords.col, coords.row + 1, 0.3, 0);
      scheduleRender();
    };

    const onDown = (e: PointerEvent): void => {
      if (isIgnoredPointerTarget(e.target, ignoreInsideSelector)) return;
      const coords = resolveGridCoords(e, parent, tileSize);
      if (!coords) return;
      if (!reducedMotion) {
        igniteGridRipple(cells, coords.col, coords.row);
        scheduleRender();
      }
      onCellClickRef.current?.({
        col: coords.col,
        row: coords.row,
        glyph: getCellEasterGlyph(coords.col, coords.row),
      });
    };

    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });

    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [canvasRef, onCellClickRef, tileSize, lineColor, ignoreInsideSelector]);
}

export function InteractivePaperGrid({
  tileSize = GRID_TILE_SIZE,
  lineColor = "rgba(11, 18, 21, 0.036)",
  ignoreInsideSelector,
  onCellClick,
}: InteractivePaperGridProps = {}): React.JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCellClickRef = useRef(onCellClick);

  useEffect(() => {
    onCellClickRef.current = onCellClick;
  }, [onCellClick]);

  usePaperGridLoop(canvasRef, onCellClickRef, tileSize, lineColor, ignoreInsideSelector);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
    />
  );
}
