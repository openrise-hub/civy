"use client";

import { useEffect, useRef, useState } from "react";

export function useScrollReveal<T extends HTMLElement>(): {
  ref: React.RefObject<T | null>;
  revealed: boolean;
} {
  const ref = useRef<T | null>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || revealed) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const alreadyInView =
      typeof window !== "undefined" &&
      el.getBoundingClientRect().top <= window.innerHeight * 0.96;

    if (reducedMotion || alreadyInView) {
      const id = window.setTimeout(() => { setRevealed(true); }, 0);
      return () => { window.clearTimeout(id); };
    }

    el.dataset.revealArmed = "true";

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" },
    );

    observer.observe(el);
    return () => { observer.disconnect(); };
  }, [revealed]);

  return { ref, revealed };
}
