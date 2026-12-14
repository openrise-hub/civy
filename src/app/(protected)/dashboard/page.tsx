import type * as React from "react";
import { getTranslations } from "next-intl/server";
import { Plus, FileText } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getResumes, createResume } from "@/lib/resumes/actions";
import { getProfile } from "@/lib/profile/actions";
import { getAllResumeViewCounts } from "@/lib/analytics/actions";
import { getFolders } from "@/lib/folders/actions";
import { Button } from "@/components/ui/button";
import { ImportTriggerButton } from "@/components/dashboard/ImportTriggerButton";
import { SandboxImportBanner } from "@/components/dashboard/SandboxImportBanner";
import { RESUME_LIMITS } from "@/constants/limits";
import { isCommunityEdition } from "@/lib/edition";
import { ResumeDashboardClient } from "./ResumeDashboardClient";
import { EmailConfirmedBanner } from "./EmailConfirmedBanner";

async function DashboardEmptyState({
  confirmed,
  importSandbox,
}: {
  confirmed: boolean;
  importSandbox: boolean;
}): Promise<React.JSX.Element> {
  const t = await getTranslations("dashboard");
  return (
    <div className="space-y-6">
      {confirmed ? <EmailConfirmedBanner /> : null}
      <SandboxImportBanner autoImport={importSandbox} />
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card py-20 px-6 text-center">
        <div className="mb-5 flex size-14 items-center justify-center rounded-xl border border-border bg-muted/60 text-primary">
          <FileText className="size-7" />
        </div>
        <h1 className="font-display mb-2 text-2xl font-bold tracking-tight">{t("welcome")}</h1>
        <p className="mb-7 max-w-md text-sm text-muted-foreground leading-relaxed">
          {t("welcomeDescription")}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button size="lg" render={<Link href="/onboarding" />}>
            <Plus className="size-4" />
            {t("getStarted")}
          </Button>
          <form action={createResume}>
            <Button type="submit" size="lg" variant="outline">
              {t("startBlank")}
            </Button>
          </form>
          <ImportTriggerButton />
        </div>
      </div>
    </div>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ confirmed?: string; import?: string; skipOnboarding?: string }>;
}): Promise<React.JSX.Element> {
  const params = await searchParams;
  const confirmed = params.confirmed === "true";
  const importSandbox = params.import === "sandbox";
  const skipOnboarding = params.skipOnboarding === "true";

  const [resumes, profile, viewCounts, folders] = await Promise.all([
    getResumes(),
    getProfile(),
    getAllResumeViewCounts(),
    getFolders(),
  ]);

  if (resumes.length === 0 && !importSandbox && !skipOnboarding) {
    redirect("/onboarding");
  }

  const isPremium = isCommunityEdition() || (profile?.is_premium ?? false);
  const maxResumes = isPremium ? RESUME_LIMITS.PRO_MAX_RESUMES : RESUME_LIMITS.FREE_MAX_RESUMES;
  const isAtLimit = !isCommunityEdition() && resumes.length >= maxResumes;

  if (resumes.length === 0) {
    return <DashboardEmptyState confirmed={confirmed} importSandbox={importSandbox} />;
  }

  return (
    <div className="space-y-4">
      <SandboxImportBanner autoImport={importSandbox} />
      <ResumeDashboardClient
        resumes={resumes}
        viewCounts={viewCounts}
        folders={folders}
        isAtLimit={isAtLimit}
        isPremium={isPremium}
        confirmed={confirmed}
      />
    </div>
  );
}
