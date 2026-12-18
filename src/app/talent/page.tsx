import type * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowLeft, ShieldCheckIcon } from "lucide-react";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";
import { Badge } from "@/components/ui/badge";
import { searchDiscoverableProfiles } from "@/lib/resumes/discovery-queries";
import { TalentDirectoryClient } from "./TalentDirectoryClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("talent");
  const title = t("metaTitle");
  const description = t("metaDescription");
  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
  };
}

export default async function TalentDirectoryPage(): Promise<React.JSX.Element> {
  const [t, profiles] = await Promise.all([
    getTranslations("talent"),
    searchDiscoverableProfiles({ limit: 50 }),
  ]);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring transition-opacity hover:opacity-85"
          >
            <span className="inline-flex dark:hidden">
              <CivyHorizontalLockup mode="paper" markClassName="h-5 w-auto" textClassName="text-lg" />
            </span>
            <span className="hidden dark:inline-flex">
              <CivyHorizontalLockup mode="ink" markClassName="h-5 w-auto" textClassName="text-lg" />
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>{t("backHome")}</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
        <div className="space-y-3 max-w-2xl">
          <Badge variant="outline" size="sm" className="gap-1.5">
            <ShieldCheckIcon className="size-3 text-primary" />
            <span>{t("badge")}</span>
          </Badge>
          <h1 className="font-display text-3xl tracking-tight text-foreground sm:text-4xl">
            {t("title")}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{t("subtitle")}</p>
          <p className="font-mono text-[11px] text-muted-foreground">{t("mcpNote")}</p>
        </div>

        <TalentDirectoryClient initialProfiles={profiles} />
      </main>
    </div>
  );
}
