"use client";

import type React from "react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { layerSrc, layerSrcSet } from "@/components/landing/layer-src";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";
import "./studio-transition.css";

type CurtainPhase = "idle" | "primed" | "closing" | "closed" | "opening";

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
        <div className="civy-portal-plate">
          <CivyHorizontalLockup mode="ink" markClassName="h-8 sm:h-10 w-auto" textClassName="text-3xl sm:text-4xl" />
        </div>
      </div>
    </div>
  );
}

export function StudioTransitionProvider({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const [phase, setPhase] = useState<CurtainPhase>("idle");
  const pendingTargetRef = useRef<string | null>(null);
  const originPathRef = useRef<string | null>(null);
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number>(0);
  const leftDoorRef = useRef<HTMLImageElement | null>(null);
  const rightDoorRef = useRef<HTMLImageElement | null>(null);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
    if (rafRef.current !== 0) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  const openDoors = useCallback(() => {
    pendingTargetRef.current = null;
    originPathRef.current = null;
    setPhase("opening");
    schedule(() => {
      setPhase("idle");
    }, 500);
  }, [schedule]);

  const navigateWithDoors = useCallback(
    (href: string) => {
      const targetPath = href.split("?")[0] ?? href;
      if (targetPath === pathname) return;
      if (prefersReducedMotion()) {
        router.push(href);
        return;
      }

      clearTimers();
      pendingTargetRef.current = targetPath;
      originPathRef.current = pathname;
      router.prefetch(href);
      setPhase("primed");

      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = window.requestAnimationFrame(() => {
          rafRef.current = 0;
          setPhase("closing");
        });
      });

      schedule(() => {
        setPhase("closed");
        router.push(href);
      }, 410);

      schedule(() => {
        if (pendingTargetRef.current !== null) {
          openDoors();
        }
      }, 1750);
    },
    [clearTimers, openDoors, pathname, router, schedule],
  );

  useEffect(() => {
    const origin = originPathRef.current;
    if (pendingTargetRef.current !== null && origin !== null && pathname !== origin) {
      clearTimers();
      schedule(() => {
        openDoors();
      }, 90);
    }
  }, [clearTimers, openDoors, pathname, schedule]);

  useEffect(() => {
    for (const img of [leftDoorRef.current, rightDoorRef.current]) {
      if (img) void img.decode().catch(() => undefined);
    }
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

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
