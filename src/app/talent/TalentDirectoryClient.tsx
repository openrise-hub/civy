"use client";

import type * as React from "react";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ExternalLinkIcon, FileCodeIcon, FileTextIcon, MapPinIcon, SearchIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { PublicTalentCard } from "@/lib/resumes/discovery-queries";
import { AVAILABILITY_OPTIONS, WORK_MODES } from "@/lib/resumes/discovery-schema";

function TalentCard({ profile }: { profile: PublicTalentCard }): React.JSX.Element {
  const t = useTranslations("talent");

  return (
    <Card className="border-border bg-card flex flex-col justify-between transition-shadow hover:shadow-md">
      <CardContent className="p-5 space-y-3">
        <div className="space-y-1">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-base font-semibold text-foreground leading-snug">
              {profile.fullName}
            </h2>
            <Badge
              variant={profile.availability === "open" ? "success" : "secondary"}
              size="sm"
            >
              {t(`availability.${profile.availability}`)}
            </Badge>
          </div>
          {profile.headline ? (
            <p className="text-xs font-medium text-muted-foreground">{profile.headline}</p>
          ) : null}
          {profile.locationRegion ? (
            <p className="inline-flex items-center gap-1 text-[11px] text-muted-foreground pt-0.5">
              <MapPinIcon className="size-3 shrink-0" />
              <span>{profile.locationRegion}</span>
            </p>
          ) : null}
        </div>

        {profile.workModes.length > 0 || profile.roleTags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {profile.workModes.map((mode) => (
              <Badge key={mode} variant="outline" size="sm">
                {t(`workModes.${mode}`)}
              </Badge>
            ))}
            {profile.roleTags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="info" size="sm">
                {tag}
              </Badge>
            ))}
          </div>
        ) : null}

        {profile.skills.length > 0 ? (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {profile.skills.slice(0, 8).map((skill) => (
              <span
                key={skill}
                className="rounded bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"
              >
                {skill}
              </span>
            ))}
          </div>
        ) : null}
      </CardContent>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-5 py-3 bg-muted/20">
        <Link href={`/p/${profile.slug}`}>
          <Button size="xs">
            <span>{t("viewProfile")}</span>
            <ExternalLinkIcon className="size-3" />
          </Button>
        </Link>
        <div className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground">
          <a
            href={`/p/${profile.slug}/llms.txt`}
            className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
          >
            <FileTextIcon className="size-3" />
            <span>{t("llmsTxt")}</span>
          </a>
          <a
            href={`/p/${profile.slug}/profile.json`}
            className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
          >
            <FileCodeIcon className="size-3" />
            <span>{t("jsonLd")}</span>
          </a>
        </div>
      </div>
    </Card>
  );
}

function matchesSearchFilter(
  profile: PublicTalentCard,
  query: string,
  availability: string,
  workMode: string,
): boolean {
  if (availability !== "all" && profile.availability !== availability) return false;
  if (workMode !== "all" && !profile.workModes.some((m) => m === workMode)) return false;
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    profile.fullName,
    profile.headline,
    profile.locationRegion,
    ...profile.roleTags,
    ...profile.skills,
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

export function TalentDirectoryClient({
  initialProfiles,
}: {
  initialProfiles: PublicTalentCard[];
}): React.JSX.Element {
  const t = useTranslations("talent");
  const [query, setQuery] = useState("");
  const [availability, setAvailability] = useState<string>("all");
  const [workMode, setWorkMode] = useState<string>("all");

  const filtered = useMemo(
    () =>
      initialProfiles.filter((profile) =>
        matchesSearchFilter(profile, query, availability, workMode),
      ),
    [initialProfiles, query, availability, workMode],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => { setQuery(e.target.value); }}
            placeholder={t("searchPlaceholder")}
            className="pl-9"
            maxLength={120}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            aria-label={t("allAvailability")}
            value={availability}
            onChange={(e) => { setAvailability(e.target.value); }}
            className="h-9 rounded-lg border border-input bg-background px-3 text-xs text-foreground outline-none focus-visible:border-ring"
          >
            <option value="all">{t("allAvailability")}</option>
            {AVAILABILITY_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{t(`availability.${opt}`)}</option>
            ))}
          </select>
          <select
            aria-label={t("allWorkModes")}
            value={workMode}
            onChange={(e) => { setWorkMode(e.target.value); }}
            className="h-9 rounded-lg border border-input bg-background px-3 text-xs text-foreground outline-none focus-visible:border-ring"
          >
            <option value="all">{t("allWorkModes")}</option>
            {WORK_MODES.map((mode) => (
              <option key={mode} value={mode}>{t(`workModes.${mode}`)}</option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center space-y-2">
          <p className="text-sm font-medium text-foreground">{t("emptyTitle")}</p>
          <p className="text-xs text-muted-foreground">{t("emptyBody")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((profile) => (
            <TalentCard key={profile.slug} profile={profile} />
          ))}
        </div>
      )}
    </div>
  );
}
