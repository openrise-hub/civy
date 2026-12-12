"use client";

import type React from "react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { layerSrc, layerSrcSet } from "@/components/landing/layer-src";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";
import "./studio-transition.css";

type CurtainPhase = "idle" | "primed" | "closing" | "closed" | "opening";

declare global {
  interface Window {
    __CIVY_DOOR_TRANSITION__?: boolean;
  }
}

interface StudioTransitionContextValue {
  navigateWithDoors: (href: string) => void;
}

const StudioTransitionContext = createContext<StudioTransitionContextValue>({
  navigateWithDoors: () => undefined,
});

function isModifiedClick(event: React.MouseEvent<HTMLAnchorElement>): boolean {
  return (
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    event.button !== 0
  );
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function PortalCurtain({
  phase,
  leftDoorRef,
  rightDoorRef,
}: {
  phase: CurtainPhase;
  leftDoorRef: React.RefObject<HTMLImageElement | null>;
  rightDoorRef: React.RefObject<HTMLImageElement | null>;
}): React.JSX.Element {
  return (
    <div className="civy-portal-curtain" data-phase={phase} aria-hidden="true">
      <img
        ref={leftDoorRef}
        src={layerSrc("w3-door-left.webp")}
        srcSet={layerSrcSet("w3-door-left.webp")}
        sizes="100vw"
        alt=""
        decoding="async"
        className="civy-portal-door civy-portal-door-left"
      />
      <img
        ref={rightDoorRef}
        src={layerSrc("w3-door-right.webp")}
        srcSet={layerSrcSet("w3-door-right.webp")}
        sizes="100vw"
        alt=""
        decoding="async"
        className="civy-portal-door civy-portal-door-right"
      />
      <div className="civy-portal-mark">
        <CivyHorizontalLockup mode="ink" markClassName="h-9 sm:h-11 w-auto" textClassName="text-3xl sm:text-4xl" />
      </div>
    </div>
  );
}

function resetDoorRefs(
  timersRef: React.RefObject<number[]>,
  rafRef: React.RefObject<number>,
): void {
  for (const id of timersRef.current) {
    window.clearTimeout(id);
  }
  timersRef.current = [];
  if (rafRef.current !== 0) {
    window.cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
  }
}

function scheduleDoubleRaf(rafRef: React.RefObject<number>, fn: () => void): void {
  rafRef.current = window.requestAnimationFrame(() => {
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = 0;
      fn();
    });
  });
}

export function StudioTransitionProvider({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const [phase, setPhase] = useState<CurtainPhase>("idle");
  const busyRef = useRef(false);
  const originPathRef = useRef<string | null>(null);
  const routeArrivedRef = useRef(false);
  const closedAtLeastOnceRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number>(0);
  const leftDoorRef = useRef<HTMLImageElement | null>(null);
  const rightDoorRef = useRef<HTMLImageElement | null>(null);

  const schedule = useCallback((fn: () => void, ms: number) => {
    timersRef.current.push(window.setTimeout(fn, ms));
  }, []);

  const openDoors = useCallback(() => {
    if (!busyRef.current) return;
    resetDoorRefs(timersRef, rafRef);
    originPathRef.current = null;
    routeArrivedRef.current = false;
    closedAtLeastOnceRef.current = false;
    scheduleDoubleRaf(rafRef, () => {
      setPhase("opening");
      schedule(() => {
        busyRef.current = false;
        window.__CIVY_DOOR_TRANSITION__ = false;
        setPhase("idle");
      }, 480);
    });
  }, [schedule]);

  const navigateWithDoors = useCallback(
    (href: string) => {
      const targetPath = href.split("?")[0] ?? href;
      if (targetPath === pathname || busyRef.current) return;
      if (prefersReducedMotion()) {
        router.push(href);
        return;
      }

      resetDoorRefs(timersRef, rafRef);
      busyRef.current = true;
      originPathRef.current = pathname;
      routeArrivedRef.current = false;
      closedAtLeastOnceRef.current = false;
      window.__CIVY_DOOR_TRANSITION__ = true;
      router.prefetch(href);
      setPhase("primed");

      scheduleDoubleRaf(rafRef, () => {
        setPhase("closing");
      });
      schedule(() => {
        setPhase("closed");
        router.push(href);
      }, 390);
      schedule(() => {
        closedAtLeastOnceRef.current = true;
        if (routeArrivedRef.current) openDoors();
      }, 580);
      schedule(() => {
        if (busyRef.current) openDoors();
      }, 2200);
    },
    [openDoors, pathname, router, schedule],
  );

  useEffect(() => {
    if (busyRef.current && originPathRef.current !== null && pathname !== originPathRef.current) {
      routeArrivedRef.current = true;
      if (closedAtLeastOnceRef.current) openDoors();
    }
  }, [openDoors, pathname]);

  useEffect(() => {
    for (const img of [leftDoorRef.current, rightDoorRef.current]) {
      if (img) void img.decode().catch(() => undefined);
    }
    return () => {
      resetDoorRefs(timersRef, rafRef);
    };
  }, []);

  return (
    <StudioTransitionContext.Provider value={{ navigateWithDoors }}>
      {children}
      <PortalCurtain phase={phase} leftDoorRef={leftDoorRef} rightDoorRef={rightDoorRef} />
    </StudioTransitionContext.Provider>
  );
}

interface StudioTransitionLinkProps extends Omit<React.ComponentProps<typeof Link>, "href"> {
  href: string;
}

export function StudioTransitionLink({
  href,
  onClick,
  children,
  ...rest
}: StudioTransitionLinkProps): React.JSX.Element {
  const { navigateWithDoors } = useContext(StudioTransitionContext);

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>): void => {
    onClick?.(event);
    if (event.defaultPrevented || isModifiedClick(event)) return;
    event.preventDefault();
    navigateWithDoors(href);
  };

  return (
    <Link href={href} onClick={handleClick} {...rest}>
      {children}
    </Link>
  );
}
