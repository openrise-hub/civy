"use client";

import { createContext, useContext, type ReactNode } from "react";

interface SaveContextValue {
  saveNow: () => Promise<void>;
  isDirty: boolean;
}

const SaveContext = createContext<SaveContextValue | undefined>(undefined);

const NOOP_SAVE_CONTEXT: SaveContextValue = {
  saveNow: () => Promise.resolve(),
  isDirty: false,
};

export function SaveProvider({
  saveNow,
  isDirty,
  children,
}: {
  saveNow: () => Promise<void>;
  isDirty: boolean;
  children: ReactNode;
}): React.JSX.Element {
  return (
    <SaveContext.Provider value={{ saveNow, isDirty }}>
      {children}
    </SaveContext.Provider>
  );
}

export function useSave(): SaveContextValue {
  const context = useContext(SaveContext);
  return context ?? NOOP_SAVE_CONTEXT;
}
