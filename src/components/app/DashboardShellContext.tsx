"use client";

import type * as React from "react";
import { createContext, useContext, useMemo, useState } from "react";

interface DashboardShellContextValue {
  sidebarSlot: React.ReactNode;
  setSidebarSlot: (slot: React.ReactNode) => void;
  importOpen: boolean;
  setImportOpen: (open: boolean) => void;
}

const DashboardShellContext = createContext<DashboardShellContextValue | null>(null);

export function DashboardShellProvider({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const [sidebarSlot, setSidebarSlot] = useState<React.ReactNode>(null);
  const [importOpen, setImportOpen] = useState(false);

  const value = useMemo(
    () => ({ sidebarSlot, setSidebarSlot, importOpen, setImportOpen }),
    [sidebarSlot, importOpen],
  );

  return (
    <DashboardShellContext.Provider value={value}>
      {children}
    </DashboardShellContext.Provider>
  );
}

export function useDashboardShell(): DashboardShellContextValue | null {
  return useContext(DashboardShellContext);
}
