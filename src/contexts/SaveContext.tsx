"use client";

import { createContext, useContext, type ReactNode } from "react";

export type SaveStatus = "saved" | "saving" | "dirty" | "error";

interface SaveContextValue {
  saveNow: () => Promise<void>;
  isDirty: boolean;
  saveStatus: SaveStatus;
  lastSavedAt: Date | null;
}

const SaveContext = createContext<SaveContextValue | undefined>(undefined);

const NOOP_SAVE_CONTEXT: SaveContextValue = {
  saveNow: () => Promise.resolve(),
  isDirty: false,
  saveStatus: "saved",
  lastSavedAt: null,
};

export function SaveProvider({
  saveNow,
  isDirty,
  saveStatus,
  lastSavedAt,
  children,
}: {
  saveNow: () => Promise<void>;
  isDirty: boolean;
  saveStatus: SaveStatus;
  lastSavedAt: Date | null;
  children: ReactNode;
}): React.JSX.Element {
  return (
    <SaveContext.Provider value={{ saveNow, isDirty, saveStatus, lastSavedAt }}>
      {children}
    </SaveContext.Provider>
  );
}

export function useSave(): SaveContextValue {
  const context = useContext(SaveContext);
  return context ?? NOOP_SAVE_CONTEXT;
}
