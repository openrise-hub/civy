"use client";

import type * as React from "react";
import { useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { CheckIcon, CopyIcon, KeyRoundIcon, RefreshCwIcon, Trash2Icon } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import {
  getApiTokenStatus,
  revokeApiTokenAction,
  rotateApiTokenAction,
  type ApiTokenStatus,
} from "@/lib/profile/api-token-actions";

function FreshTokenBanner({ token }: { token: string }): React.JSX.Element {
  const t = useTranslations("settings.apiCard");
  const [copied, setCopied] = useState(false);

  return (
    <div className="rounded-lg border border-primary/40 bg-primary/5 p-3.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-foreground">
          {t("tokenBanner")}
        </p>
        <Button
          size="xs"
          variant="outline"
          onClick={() => {
            void navigator.clipboard.writeText(token).then(() => {
              setCopied(true);
              setTimeout(() => { setCopied(false); }, 2000);
            });
          }}
        >
          {copied ? <CheckIcon className="size-3 text-primary" /> : <CopyIcon className="size-3" />}
          <span>{copied ? t("copied") : t("copy")}</span>
        </Button>
      </div>
      <p className="font-mono text-xs break-all text-foreground" dir="ltr">{token}</p>
    </div>
  );
}

function SyncCommandSnippet({ token }: { token: string | null }): React.JSX.Element {
  const t = useTranslations("settings.apiCard");
  const [copied, setCopied] = useState(false);
  const origin = typeof window !== "undefined" ? window.location.origin : "https://civy.live";
  const curlExample = `curl -X PUT "${origin}/api/v1/resumes/<RESUME_ID>/sync" \\\n  -H "Authorization: Bearer ${token ?? "cvy_your_token"}" \\\n  -H "Content-Type: application/yaml" \\\n  --data-binary @resume.yaml`;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{t("snippetLabel")}</span>
        <Button
          size="xs"
          variant="ghost"
          onClick={() => {
            void navigator.clipboard.writeText(curlExample).then(() => {
              setCopied(true);
              setTimeout(() => { setCopied(false); }, 2000);
            });
          }}
        >
          {copied ? <CheckIcon className="size-3 text-primary" /> : <CopyIcon className="size-3" />}
          <span>{copied ? t("copied") : t("copyCurl")}</span>
        </Button>
      </div>
      <pre dir="ltr" className="overflow-x-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-[11px] leading-relaxed text-foreground">
        {curlExample}
      </pre>
    </div>
  );
}

interface DeveloperApiCardProps {
  controlled?: ApiTokenStatus | null | undefined;
  freshToken?: string | null | undefined;
  onStatusChange?: ((next: ApiTokenStatus) => void) | undefined;
  onFreshTokenChange?: ((next: string | null) => void) | undefined;
}

function useDeveloperTokenState(props: DeveloperApiCardProps) {
  const [localStatus, setLocalStatus] = useState<ApiTokenStatus | null>(null);
  const [localFreshToken, setLocalFreshToken] = useState<string | null>(null);

  const isControlled = props.controlled !== undefined && props.onStatusChange !== undefined;
  const status = isControlled ? props.controlled : localStatus;
  const freshToken = props.onFreshTokenChange ? (props.freshToken ?? null) : localFreshToken;

  useEffect(() => {
    if (isControlled) return;
    void getApiTokenStatus().then(setLocalStatus);
  }, [isControlled]);

  return {
    status: status ?? null,
    freshToken,
    setStatus: props.onStatusChange ?? setLocalStatus,
    setFreshToken: props.onFreshTokenChange ?? setLocalFreshToken,
  };
}

export function DeveloperApiCard(input: {
  status?: ApiTokenStatus | null;
  freshToken?: string | null;
  onStatusChange?: (next: ApiTokenStatus) => void;
  onFreshTokenChange?: (next: string | null) => void;
} = {}): React.JSX.Element {
  const t = useTranslations("settings.apiCard");
  const [pending, startTransition] = useTransition();
  const { status, freshToken, setStatus, setFreshToken } = useDeveloperTokenState({
    controlled: input.status,
    freshToken: input.freshToken,
    onStatusChange: input.onStatusChange,
    onFreshTokenChange: input.onFreshTokenChange,
  });

  const handleRotate = (): void => {
    startTransition(async () => {
      const res = await rotateApiTokenAction();
      if (!res.ok) {
        toastManager.add({ type: "error", title: res.error });
        return;
      }
      setFreshToken(res.token);
      setStatus({ hasToken: true, preview: res.preview, createdAt: res.createdAt });
      toastManager.add({ type: "success", title: t("tokenGenerated") });
    });
  };

  const handleRevoke = (): void => {
    startTransition(async () => {
      const res = await revokeApiTokenAction();
      if (!res.ok) {
        toastManager.add({ type: "error", title: res.error ?? t("revokeFailed") });
        return;
      }
      setFreshToken(null);
      setStatus({ hasToken: false, preview: null, createdAt: null });
      toastManager.add({ type: "success", title: t("tokenRevoked") });
    });
  };

  const hasToken = Boolean(status?.hasToken);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <KeyRoundIcon className="size-5 text-primary" />
          <CardTitle>{t("title")}</CardTitle>
        </div>
        <CardDescription>
          {t("description")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 p-3.5 text-sm">
          <div className="space-y-0.5">
            <p className="font-medium text-foreground">
              {hasToken ? t("activeToken") : t("noToken")}
            </p>
            <p className="font-mono text-xs text-muted-foreground">
              {hasToken ? (status?.preview ?? t("activeBadge")) : t("inactiveHelper")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={handleRotate} disabled={pending}>
              <RefreshCwIcon className="size-3.5" />
              <span>{hasToken ? t("rotateToken") : t("generateToken")}</span>
            </Button>
            {hasToken ? (
              <Button size="sm" variant="outline" onClick={handleRevoke} disabled={pending}>
                <Trash2Icon className="size-3.5" />
                <span>{t("revoke")}</span>
              </Button>
            ) : null}
          </div>
        </div>

        {freshToken ? <FreshTokenBanner token={freshToken} /> : null}
        <SyncCommandSnippet token={freshToken} />
      </CardContent>
    </Card>
  );
}
