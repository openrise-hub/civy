"use client";

import type React from "react";
import { useEffect, useRef } from "react";
import {
  decayGridCells,
  drawPaperGrid,
  GRID_TILE_SIZE,
  type GridCellState,
  igniteGridCell,
  igniteGridRipple,
} from "./paper-grid-canvas";

export function InteractivePaperGrid(): React.JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cells = new Map<string, GridCellState>();
    let rafId = 0;

    const syncSize = (): { width: number; height: number } => {
      const width = parent.clientWidth || 1200;
      const height = parent.clientHeight || 1600;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { width, height };
    };

    const renderFrame = (): void => {
      rafId = 0;
      const width = parent.clientWidth || 1200;
      const height = parent.clientHeight || 1600;
      drawPaperGrid(ctx, width, height, cells);
      if (decayGridCells(cells)) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const scheduleRender = (): void => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const initial = syncSize();
    drawPaperGrid(ctx, initial.width, initial.height, cells);
    if (reducedMotion) return;

    const onResize = (): void => {
      const next = syncSize();
      drawPaperGrid(ctx, next.width, next.height, cells);
    };

    const resolveCoords = (e: PointerEvent): { col: number; row: number } | null => {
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
        col: Math.floor((e.clientX - rect.left) / GRID_TILE_SIZE),
        row: Math.floor((e.clientY - rect.top) / GRID_TILE_SIZE),
      };
    };

    const onMove = (e: PointerEvent): void => {
      const coords = resolveCoords(e);
      if (!coords) return;
      igniteGridCell(cells, coords.col, coords.row, 1, 0);
      igniteGridCell(cells, coords.col + 1, coords.row, 0.3, 0);
      igniteGridCell(cells, coords.col, coords.row + 1, 0.3, 0);
      scheduleRender();
    };

    const onDown = (e: PointerEvent): void => {
      const coords = resolveCoords(e);
      if (!coords) return;
      igniteGridRipple(cells, coords.col, coords.row);
      scheduleRender();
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
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
    />
  );
}
