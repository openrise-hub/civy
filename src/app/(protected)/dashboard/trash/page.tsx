import type * as React from "react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowLeft, Trash2 } from "lucide-react";
import { getDeletedResumes } from "@/lib/resumes/management-actions";
import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/app/AppShell";
import { TrashCard } from "./TrashCard";

export default async function TrashPage(): Promise<React.JSX.Element> {
  const t = await getTranslations("dashboard");
  const deletedResumes = await getDeletedResumes();

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-baseline gap-2.5 pb-5 border-b border-border">
          <h1 className="font-display text-2xl font-bold tracking-tight">{t("trash")}</h1>
          <span className="text-sm font-medium tabular-nums text-muted-foreground">
            {deletedResumes.length}
          </span>
        </div>

        {deletedResumes.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card py-20 px-6 text-center">
            <div className="mb-4 flex size-12 items-center justify-center rounded-xl border border-border bg-muted text-muted-foreground">
              <Trash2 className="size-5" />
            </div>
            <h2 className="font-display mb-1.5 text-lg font-semibold tracking-tight">
              {t("trashEmpty")}
            </h2>
            <p className="mb-6 max-w-sm text-sm text-muted-foreground">
              {t("trashEmptyDescription")}
            </p>
            <Button variant="outline" render={<Link href="/dashboard" />}>
              <ArrowLeft className="size-4" />
              {t("backToDashboard")}
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {deletedResumes.map((resume) => (
              <TrashCard key={resume.id} resume={resume} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
