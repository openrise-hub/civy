"use client";

import type React from "react";
import { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import {
  createTransitionBubbles,
  stepTransitionBubbles,
  type TransitionBubble,
} from "./liquid-bubble-physics";

function syncWaveCircles(
  crestRefs: (SVGCircleElement | null)[],
  obsidianRefs: (SVGCircleElement | null)[],
  bodies: TransitionBubble[],
  direction: 1 | -1,
): void {
  const leadOffset = direction * 18;
  for (let i = 0; i < bodies.length; i += 1) {
    const body = bodies[i];
    const crest = crestRefs[i];
    const obsidian = obsidianRefs[i];
    if (!body) continue;

    if (crest) {
      crest.setAttribute("cx", (body.x + leadOffset).toFixed(1));
      crest.setAttribute("cy", body.y.toFixed(1));
      crest.setAttribute("r", (body.radius * 1.02).toFixed(1));
    }
    if (obsidian) {
      obsidian.setAttribute("cx", body.x.toFixed(1));
      obsidian.setAttribute("cy", body.y.toFixed(1));
      obsidian.setAttribute("r", body.radius.toFixed(1));
    }
  }
}

interface WaveTweenConfig {
  root: HTMLDivElement;
  crestRefs: React.RefObject<(SVGCircleElement | null)[]>;
  obsidianRefs: React.RefObject<(SVGCircleElement | null)[]>;
  direction: 1 | -1;
  onMidpointSwap: () => void;
  onComplete: () => void;
}

function runWaveBubbleTween(config: WaveTweenConfig): () => void {
  const { root, crestRefs, obsidianRefs, direction, onMidpointSwap, onComplete } = config;
  const bodies = createTransitionBubbles(22);
  const w = root.clientWidth || 1200;
  const h = root.clientHeight || 620;
  const startX = direction === 1 ? -0.22 * w : 1.22 * w;
  for (const body of bodies) {
    body.x = startX;
    body.y = body.laneY * h;
  }

  const state = { progress: 0 };
  let swapped = false;

  const tween = gsap.to(state, {
    progress: 1,
    duration: 0.92,
    ease: "power2.inOut",
    onUpdate: () => {
      stepTransitionBubbles(bodies, {
        width: root.clientWidth || 1200,
        height: root.clientHeight || 620,
        progress: state.progress,
        direction,
        timeSec: state.progress * 0.92,
      });
      syncWaveCircles(crestRefs.current, obsidianRefs.current, bodies, direction);
      if (!swapped && state.progress >= 0.47) {
        swapped = true;
        onMidpointSwap();
      }
    },
    onComplete: () => {
      if (!swapped) onMidpointSwap();
      onComplete();
    },
  });

  return () => {
    tween.kill();
  };
}

function TransitionSvgWaveLayer({
  bubbles,
  crestRefs,
  obsidianRefs,
}: {
  bubbles: TransitionBubble[];
  crestRefs: React.RefObject<(SVGCircleElement | null)[]>;
  obsidianRefs: React.RefObject<(SVGCircleElement | null)[]>;
}): React.JSX.Element {
  return (
    <svg className="block h-full w-full">
      <defs>
        <filter id="civy-mode-goo" x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="16" result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -10"
            result="goo"
          />
        </filter>
      </defs>

      <g filter="url(#civy-mode-goo)">
        {bubbles.map((body) => (
          <circle
            key={`crest-${String(body.id)}`}
            ref={(el) => {
              crestRefs.current[body.id] = el;
            }}
            cx={body.x}
            cy={body.y}
            r="0"
            fill="#059669"
          />
        ))}
      </g>

      <g filter="url(#civy-mode-goo)">
        {bubbles.map((body) => (
          <circle
            key={`ink-${String(body.id)}`}
            ref={(el) => {
              obsidianRefs.current[body.id] = el;
            }}
            cx={body.x}
            cy={body.y}
            r="0"
            fill="#0B1215"
          />
        ))}
      </g>
    </svg>
  );
}

export function TemplateModeTransition({
  active,
  direction,
  runId,
  onMidpointSwap,
  onComplete,
}: {
  active: boolean;
  direction: 1 | -1;
  runId: number;
  onMidpointSwap: () => void;
  onComplete: () => void;
}): React.JSX.Element | null {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const crestRefs = useRef<(SVGCircleElement | null)[]>([]);
  const obsidianRefs = useRef<(SVGCircleElement | null)[]>([]);
  const swapRef = useRef(onMidpointSwap);
  const doneRef = useRef(onComplete);
  const bubbles = useMemo(() => createTransitionBubbles(22), []);

  useEffect(() => {
    swapRef.current = onMidpointSwap;
    doneRef.current = onComplete;
  });

  useEffect(() => {
    if (!active) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      swapRef.current();
      doneRef.current();
      return;
    }
    const root = rootRef.current;
    if (!root) return;
    return runWaveBubbleTween({
      root,
      crestRefs,
      obsidianRefs,
      direction,
      onMidpointSwap: () => { swapRef.current(); },
      onComplete: () => { doneRef.current(); },
    });
  }, [active, direction, runId]);

  if (!active) return null;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden rounded-2xl"
    >
      <TransitionSvgWaveLayer
        bubbles={bubbles}
        crestRefs={crestRefs}
        obsidianRefs={obsidianRefs}
      />
    </div>
  );
}
