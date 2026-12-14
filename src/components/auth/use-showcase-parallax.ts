import type React from "react";
import { useEffect } from "react";

export function useShowcasePointerParallax(
  containerRef: React.RefObject<HTMLElement | null>,
  backdropRef: React.RefObject<HTMLImageElement | null>,
  deckRef: React.RefObject<HTMLDivElement | null>,
): void {
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const disabled =
      window.matchMedia("(pointer: coarse)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (disabled) return;

    let rafId = 0;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;

    const onMove = (e: PointerEvent): void => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      tx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      ty = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const onLeave = (): void => {
      tx = 0;
      ty = 0;
    };

    const tick = (): void => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      if (backdropRef.current) {
        const bgX = (cx * -1.2).toFixed(2);
        const bgY = (cy * -1.0).toFixed(2);
        backdropRef.current.style.transform = `translate3d(${bgX}%, ${bgY}%, 0) scale(1.04)`;
      }
      if (deckRef.current) {
        const deckX = (cx * 9).toFixed(2);
        const deckY = (cy * 6).toFixed(2);
        deckRef.current.style.transform = `translate3d(${deckX}px, ${deckY}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [backdropRef, containerRef, deckRef]);
}
