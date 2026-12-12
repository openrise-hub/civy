import type * as React from "react";
import { DashboardShellProvider } from "@/components/app/DashboardShellContext";
import { AppShell } from "@/components/app/AppShell";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <DashboardShellProvider>
      <AppShell>{children}</AppShell>
    </DashboardShellProvider>
  );
}
