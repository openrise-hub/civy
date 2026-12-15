import type * as React from "react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";
import { getContactEmail, getLegalEntityName } from "@/lib/edition";

export interface LegalSection {
  heading: string;
  paragraphs: string[];
}

interface LegalPageLayoutProps {
  title: string;
  subtitle: string;
  lastUpdated: string;
  activePath: "/privacy" | "/terms" | "/refunds" | "/legal";
  sections: LegalSection[];
}

const LEGAL_LINKS = [
  { href: "/legal", key: "legal" },
  { href: "/privacy", key: "privacy" },
  { href: "/terms", key: "terms" },
  { href: "/refunds", key: "refunds" },
] as const;

export async function LegalPageLayout({
  title,
  subtitle,
  lastUpdated,
  activePath,
  sections,
}: LegalPageLayoutProps): Promise<React.JSX.Element> {
  const t = await getTranslations("legal");
  const contactEmail = getContactEmail();
  const legalEntity = getLegalEntityName();

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring transition-opacity hover:opacity-85"
            aria-label="civy.live"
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
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
            <span>{t("backToHome")}</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-10 border-b border-border pb-8">
          <div className="mb-4 h-1.5 w-12 bg-primary" aria-hidden="true" />
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">{subtitle}</p>
          <p className="mt-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {t("lastUpdated", { date: lastUpdated })}
          </p>
        </div>

        <article className="space-y-8">
          {sections.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">
                {section.heading}
              </h2>
              <div className="space-y-3 text-sm leading-7 text-muted-foreground sm:text-[15px]">
                {section.paragraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </article>

        <footer className="mt-14 flex flex-col gap-4 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>
            {legalEntity} ({contactEmail})
          </span>
          <nav className="flex flex-wrap items-center gap-5" aria-label={t("navAria")}>
            {LEGAL_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={activePath === item.href ? "page" : undefined}
                className={
                  activePath === item.href
                    ? "font-semibold text-foreground"
                    : "transition-colors hover:text-foreground"
                }
              >
                {t(`links.${item.key}`)}
              </Link>
            ))}
          </nav>
        </footer>
      </main>
    </div>
  );
}
