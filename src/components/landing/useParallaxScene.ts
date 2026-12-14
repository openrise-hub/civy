"use client";

import { useEffect, useRef } from "react";
import type React from "react";

export function useScrollProgressBar<T extends HTMLElement>(): React.RefObject<T | null> {
  const barRef = useRef<T | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (barRef.current) barRef.current.style.opacity = "0";
      return;
    }

    let rafId = 0;
    const update = (): void => {
      rafId = 0;
      const el = barRef.current;
      if (!el) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      el.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    const schedule = (): void => {
      if (rafId === 0) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return barRef;
}

export function useParallaxTrack<
  C extends HTMLElement = HTMLElement,
  M extends HTMLElement = HTMLElement,
>(
  speed = 24,
  baseScale = 1.06,
): {
  containerRef: React.RefObject<C | null>;
  mediaRef: React.RefObject<M | null>;
} {
  const containerRef = useRef<C | null>(null);
  const mediaRef = useRef<M | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (mediaRef.current) {
        mediaRef.current.style.transform = `translate3d(0, 0px, 0) scale(${String(baseScale)})`;
      }
      return;
    }

    let rafId = 0;
    const update = (): void => {
      rafId = 0;
      const container = containerRef.current;
      const media = mediaRef.current;
      if (!container || !media) return;
      const rect = container.getBoundingClientRect();
      const vh = window.innerHeight > 0 ? window.innerHeight : 900;
      const offset = (rect.top + rect.height / 2 - vh / 2) / (vh + rect.height);
      const clamped = Math.max(-0.5, Math.min(0.5, offset));
      const shift = clamped * speed;
      media.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0) scale(${String(baseScale)})`;
    };

    const schedule = (): void => {
      if (rafId === 0) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [speed, baseScale]);

  return { containerRef, mediaRef };
}
