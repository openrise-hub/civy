import "server-only";
import { AI_QUOTA_LIMITS, resolveAiActionCost } from "@/constants/limits";
import { isCommunityEdition } from "@/lib/edition";
import { createAdminClient } from "@/lib/supabase/admin";

export interface AiQuotaSnapshot {
  used: number;
  limit: number;
  remaining: number;
  isPremium: boolean;
  unlimited: boolean;
  periodYm: string;
  resetsAt: string;
}

export type ConsumeAiQuotaResult =
  | { allowed: true; snapshot: AiQuotaSnapshot; cost: number }
  | { allowed: false; snapshot: AiQuotaSnapshot; cost: number };

export function getCurrentPeriodYm(now: Date = new Date()): string {
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function getNextPeriodResetIso(now: Date = new Date()): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0, 0)).toISOString();
}

function buildSnapshot(params: {
  used: number;
  limit: number;
  isPremium: boolean;
  unlimited: boolean;
  periodYm: string;
  resetsAt: string;
}): AiQuotaSnapshot {
  const safeUsed = Math.max(0, params.used);
  const remaining = params.unlimited
    ? params.limit
    : Math.max(0, params.limit - safeUsed);
  return {
    used: safeUsed,
    limit: params.limit,
    remaining,
    isPremium: params.isPremium,
    unlimited: params.unlimited,
    periodYm: params.periodYm,
    resetsAt: params.resetsAt,
  };
}

async function resolveUserTierLimit(userId: string): Promise<{
  isPremium: boolean;
  limit: number;
  unlimited: boolean;
}> {
  if (isCommunityEdition()) {
    return {
      isPremium: true,
      limit: AI_QUOTA_LIMITS.PRO_MONTHLY_CREDITS,
      unlimited: true,
    };
  }

  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("is_premium")
    .eq("id", userId)
    .maybeSingle();

  const isPremium = Boolean((data as { is_premium?: boolean | null } | null)?.is_premium);
  return {
    isPremium,
    limit: isPremium ? AI_QUOTA_LIMITS.PRO_MONTHLY_CREDITS : AI_QUOTA_LIMITS.FREE_MONTHLY_CREDITS,
    unlimited: false,
  };
}

export async function getUserAiQuotaSnapshot(userId: string): Promise<AiQuotaSnapshot> {
  const now = new Date();
  const periodYm = getCurrentPeriodYm(now);
  const resetsAt = getNextPeriodResetIso(now);
  const tier = await resolveUserTierLimit(userId);

  if (tier.unlimited) {
    return buildSnapshot({ ...tier, used: 0, periodYm, resetsAt });
  }

  const admin = createAdminClient();
  const { data } = await admin
    .from("ai_usage_monthly")
    .select("credits_used")
    .eq("user_id", userId)
    .eq("period_ym", periodYm)
    .maybeSingle();

  const used = (data as { credits_used?: number | null } | null)?.credits_used ?? 0;
  return buildSnapshot({ ...tier, used, periodYm, resetsAt });
}

interface RpcConsumeRow {
  allowed?: boolean | null;
  credits_used?: number | null;
}

export async function consumeUserAiCredits(
  userId: string,
  routeKey: string,
): Promise<ConsumeAiQuotaResult> {
  const now = new Date();
  const periodYm = getCurrentPeriodYm(now);
  const resetsAt = getNextPeriodResetIso(now);
  const tier = await resolveUserTierLimit(userId);
  const cost = resolveAiActionCost(routeKey);

  if (tier.unlimited) {
    return {
      allowed: true,
      cost: 0,
      snapshot: buildSnapshot({ ...tier, used: 0, periodYm, resetsAt }),
    };
  }

  const admin = createAdminClient();
  const rpcResult = await admin.rpc("consume_ai_credits", {
    p_user_id: userId,
    p_period_ym: periodYm,
    p_cost: cost,
    p_limit: tier.limit,
  });

  if (rpcResult.error) {
    console.error("Failed to check AI quota:", rpcResult.error.message);
    return {
      allowed: false,
      cost,
      snapshot: buildSnapshot({ ...tier, used: tier.limit, periodYm, resetsAt }),
    };
  }

  const rawData: unknown = rpcResult.data;
  const row = (Array.isArray(rawData) ? rawData[0] : rawData) as RpcConsumeRow | null;
  const allowed = Boolean(row?.allowed);
  const used = row?.credits_used ?? 0;
  const snapshot = buildSnapshot({ ...tier, used, periodYm, resetsAt });

  return allowed ? { allowed: true, snapshot, cost } : { allowed: false, snapshot, cost };
}

export async function refundUserAiCredits(userId: string, routeKey: string): Promise<void> {
  if (isCommunityEdition()) return;
  const cost = resolveAiActionCost(routeKey);
  const periodYm = getCurrentPeriodYm();
  const admin = createAdminClient();
  const { error } = await admin.rpc("refund_ai_credits", {
    p_user_id: userId,
    p_period_ym: periodYm,
    p_cost: cost,
  });
  if (error) {
    console.error("Failed to refund AI quota:", error.message);
  }
}

interface RpcPublicQaRow {
  allowed?: boolean | null;
  questions_used?: number | null;
}

export async function consumePublicQaQuota(
  resumeId: string,
  ownerIsPremium: boolean,
): Promise<{ allowed: boolean; used: number; limit: number }> {
  const limit = ownerIsPremium
    ? AI_QUOTA_LIMITS.PRO_PUBLIC_QA_MONTHLY
    : AI_QUOTA_LIMITS.FREE_PUBLIC_QA_MONTHLY;

  if (isCommunityEdition()) {
    return { allowed: true, used: 0, limit };
  }

  const admin = createAdminClient();
  const rpcResult = await admin.rpc("consume_public_qa_quota", {
    p_resume_id: resumeId,
    p_period_ym: getCurrentPeriodYm(),
    p_limit: limit,
  });

  if (rpcResult.error) {
    console.error("Failed to check public QA quota:", rpcResult.error.message);
    return { allowed: false, used: limit, limit };
  }

  const rawData: unknown = rpcResult.data;
  const row = (Array.isArray(rawData) ? rawData[0] : rawData) as RpcPublicQaRow | null;
  return {
    allowed: Boolean(row?.allowed),
    used: row?.questions_used ?? 0,
    limit,
  };
}
