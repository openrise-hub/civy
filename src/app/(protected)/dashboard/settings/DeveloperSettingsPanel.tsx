"use client";

import type * as React from "react";
import { useEffect, useState } from "react";
import { useUser } from "@/contexts/UserContext";
import { getApiTokenStatus, type ApiTokenStatus } from "@/lib/profile/api-token-actions";
import { DeveloperApiCard } from "./DeveloperApiCard";
import { McpConnectCard } from "./McpConnectCard";

export function DeveloperSettingsPanel(): React.JSX.Element {
  const { isPremium } = useUser();
  const [status, setStatus] = useState<ApiTokenStatus | null>(null);
  const [freshToken, setFreshToken] = useState<string | null>(null);

  useEffect(() => {
    void getApiTokenStatus().then(setStatus);
  }, []);

  return (
    <div className="space-y-5">
      <DeveloperApiCard
        status={status}
        freshToken={freshToken}
        onStatusChange={setStatus}
        onFreshTokenChange={setFreshToken}
      />
      <McpConnectCard
        freshToken={freshToken}
        hasToken={Boolean(status?.hasToken)}
        isProAccess={isPremium}
        isLoadingPlan={false}
      />
    </div>
  );
}
