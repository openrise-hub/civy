"use client";

import type * as React from "react";
import { useEffect, useState, useTransition } from "react";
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
  const [copied, setCopied] = useState(false);

  return (
    <div className="rounded-lg border border-primary/40 bg-primary/5 p-3.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-foreground">
          Copy your new token now (shown once)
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
          <span>{copied ? "Copied" : "Copy"}</span>
        </Button>
      </div>
      <p className="font-mono text-xs break-all text-foreground">{token}</p>
    </div>
  );
}

function SyncCommandSnippet({ token }: { token: string | null }): React.JSX.Element {
  const [copied, setCopied] = useState(false);
  const origin = typeof window !== "undefined" ? window.location.origin : "https://civy.live";
  const curlExample = `curl -X PUT "${origin}/api/v1/resumes/<RESUME_ID>/sync" \\\n  -H "Authorization: Bearer ${token ?? "cvy_your_token"}" \\\n  -H "Content-Type: application/yaml" \\\n  --data-binary @resume.yaml`;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">Sync command example</span>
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
          <span>{copied ? "Copied" : "Copy curl"}</span>
        </Button>
      </div>
      <pre className="overflow-x-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-[11px] leading-relaxed text-foreground">
        {curlExample}
      </pre>
    </div>
  );
}

export function DeveloperApiCard(): React.JSX.Element {
  const [status, setStatus] = useState<ApiTokenStatus | null>(null);
  const [freshToken, setFreshToken] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    void getApiTokenStatus().then(setStatus);
  }, []);

  const handleRotate = (): void => {
    startTransition(async () => {
      const res = await rotateApiTokenAction();
      if (!res.ok) {
        toastManager.add({ type: "error", title: res.error });
        return;
      }
      setFreshToken(res.token);
      setStatus({ hasToken: true, preview: res.preview, createdAt: res.createdAt });
      toastManager.add({ type: "success", title: "Personal API token generated" });
    });
  };

  const handleRevoke = (): void => {
    startTransition(async () => {
      const res = await revokeApiTokenAction();
      if (!res.ok) {
        toastManager.add({ type: "error", title: res.error ?? "Failed to revoke token" });
        return;
      }
      setFreshToken(null);
      setStatus({ hasToken: false, preview: null, createdAt: null });
      toastManager.add({ type: "success", title: "API token revoked" });
    });
  };

  const hasToken = Boolean(status?.hasToken);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <KeyRoundIcon className="size-5 text-primary" />
          <CardTitle>Personal API &amp; Git Sync</CardTitle>
        </div>
        <CardDescription>
          Sync a Civy YAML, RenderCV YAML, or JSON Resume file from your terminal or GitHub Actions
          directly to your live resume URL.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 p-3.5 text-sm">
          <div className="space-y-0.5">
            <p className="font-medium text-foreground">
              {hasToken ? "Active personal token" : "No active token"}
            </p>
            <p className="font-mono text-xs text-muted-foreground">
              {hasToken ? (status?.preview ?? "Active") : "Generate a token to enable CLI sync."}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={handleRotate} disabled={pending}>
              <RefreshCwIcon className="size-3.5" />
              <span>{hasToken ? "Rotate token" : "Generate token"}</span>
            </Button>
            {hasToken ? (
              <Button size="sm" variant="outline" onClick={handleRevoke} disabled={pending}>
                <Trash2Icon className="size-3.5" />
                <span>Revoke</span>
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
