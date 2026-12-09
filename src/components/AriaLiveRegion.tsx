"use client";

import type * as React from "react";
import { useEffect, useState } from "react";
import { create } from "zustand";

interface AriaLiveState {
  message: string;
  announce: (message: string) => void;
  clear: () => void;
}

export const useAriaLive = create<AriaLiveState>((set) => ({
  message: "",
  announce: (message: string) => { set({ message }); },
  clear: () => { set({ message: "" }); },
}));

export function AriaLiveRegion(): React.JSX.Element | null {
  const message = useAriaLive((state) => state.message);
  const clear = useAriaLive((state) => state.clear);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => { setMounted(true); }, 0);
    return () => { clearTimeout(timer); };
  }, []);

  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(() => { clear(); }, 3000);
    return () => { clearTimeout(timeout); };
  }, [message, clear]);

  if (!mounted) return null;

  return (
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {message}
    </div>
  );
}
