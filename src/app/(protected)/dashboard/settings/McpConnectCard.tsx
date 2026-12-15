"use client";

import type * as React from "react";
import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowUpRightIcon, BotIcon, CheckIcon, CopyIcon, LockIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  buildMcpClientSnippet,
  buildMcpEndpointUrl,
  MCP_CLIENT_OPTIONS,
  type McpClientId,
} from "@/lib/mcp/client-snippets";
import { cn } from "@/lib/utils";

interface McpConnectCardProps {
  freshToken: string | null;
  hasToken: boolean;
  isProAccess: boolean;
  isLoadingPlan: boolean;
}

function CopySnippetButton({
  value,
  idleLabel,
  copiedLabel,
}: {
  value: string;
  idleLabel: string;
  copiedLabel: string;
}): React.JSX.Element {
  const [copied, setCopied] = useState(false);

  return (
    <Button
      size="xs"
      variant="ghost"
      onClick={() => {
        void navigator.clipboard.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => { setCopied(false); }, 2000);
        });
      }}
    >
      {copied ? <CheckIcon className="size-3 text-primary" /> : <CopyIcon className="size-3" />}
      <span>{copied ? copiedLabel : idleLabel}</span>
    </Button>
  );
}

function McpProGateNotice(): React.JSX.Element {
  const t = useTranslations("settings.mcpCard");

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 p-3.5 text-sm">
      <div className="flex items-start gap-2.5">
        <LockIcon className="size-4 shrink-0 mt-0.5 text-muted-foreground" />
        <div className="space-y-0.5">
          <p className="font-medium text-foreground">{t("proRequiredTitle")}</p>
          <p className="text-xs text-muted-foreground">{t("proRequiredDescription")}</p>
        </div>
      </div>
      <Button size="sm" render={<Link href="/upgrade" />}>
        <span>{t("upgradeCta")}</span>
        <ArrowUpRightIcon className="size-3.5" />
      </Button>
    </div>
  );
}

function resolveTokenHintKey(freshToken: string | null, hasToken: boolean): string {
  if (freshToken) return "tokenReadyHint";
  if (hasToken) return "tokenStoredHint";
  return "tokenMissingHint";
}

function McpSetupBody({
  freshToken,
  hasToken,
}: {
  freshToken: string | null;
  hasToken: boolean;
}): React.JSX.Element {
  const t = useTranslations("settings.mcpCard");
  const [activeClient, setActiveClient] = useState<McpClientId>("claude");
  const origin = typeof window !== "undefined" ? window.location.origin : "https://civy.live";
  const endpointUrl = buildMcpEndpointUrl(origin);
  const snippet = buildMcpClientSnippet(origin, freshToken, activeClient);
  const tokenNote = t(resolveTokenHintKey(freshToken, hasToken));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3.5 py-2.5">
        <div className="min-w-0 space-y-0.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {t("endpointLabel")}
          </p>
          <p className="font-mono text-xs break-all text-foreground" dir="ltr">
            {endpointUrl}
          </p>
        </div>
        <CopySnippetButton
          value={endpointUrl}
          idleLabel={t("copyUrl")}
          copiedLabel={t("copied")}
        />
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label={t("clientTabsLabel")}
            className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5"
          >
            {MCP_CLIENT_OPTIONS.map((client) => {
              const selected = activeClient === client.id;
              return (
                <button
                  key={client.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => { setActiveClient(client.id); }}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    selected
                      ? "bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {client.label}
                </button>
              );
            })}
          </div>
          <CopySnippetButton
            value={snippet}
            idleLabel={t("copyConfig")}
            copiedLabel={t("copied")}
          />
        </div>

        <pre
          dir="ltr"
          role="tabpanel"
          className="h-44 overflow-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-[11px] leading-relaxed text-foreground"
        >
          {snippet}
        </pre>
      </div>

      <div className="space-y-1 text-xs text-muted-foreground">
        <p>{tokenNote}</p>
        <p>{t("capabilitiesSummary")}</p>
      </div>
    </div>
  );
}

function renderMcpContent(props: McpConnectCardProps): React.JSX.Element {
  if (props.isLoadingPlan) {
    return <div className="h-48 rounded-lg border border-border bg-muted/20 animate-pulse" />;
  }
  if (props.isProAccess) {
    return <McpSetupBody freshToken={props.freshToken} hasToken={props.hasToken} />;
  }
  return <McpProGateNotice />;
}

export function McpConnectCard(props: McpConnectCardProps): React.JSX.Element {
  const t = useTranslations("settings.mcpCard");

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BotIcon className="size-5 text-primary" />
            <CardTitle>{t("title")}</CardTitle>
          </div>
          <span className="rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-foreground">
            {t("proBadge")}
          </span>
        </div>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent>{renderMcpContent(props)}</CardContent>
    </Card>
  );
}
