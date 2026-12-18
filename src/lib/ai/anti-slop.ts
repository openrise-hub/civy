import type { Resume } from "@/types/resume";

export type SlopIssueKind =
  | "cliche"
  | "vague_impact"
  | "passive_duty"
  | "unanchored_metric";

export interface BulletDiagnostic {
  itemId: string;
  sectionId: string;
  sectionTitle: string;
  text: string;
  reasons: SlopIssueKind[];
  matchedPhrases: string[];
  severity: "high" | "medium";
  weaknessScore: number;
}

export interface ResumeSignalAudit {
  signalScore: number;
  weakItemCount: number;
  totalItemCount: number;
  clicheCount: number;
  vagueImpactCount: number;
  passiveDutyCount: number;
  unanchoredMetricCount: number;
  diagnostics: BulletDiagnostic[];
}

const CLICHE_PHRASES: readonly string[] = [
  "cross-functional synergy",
  "proven track record",
  "seasoned professional",
  "fast-paced environment",
  "think outside the box",
  "navigated complexities",
  "fostered innovation",
  "passionate about",
  "results-driven",
  "results driven",
  "detail-oriented",
  "thought leader",
  "best-in-class",
  "game-changer",
  "game changer",
  "cutting-edge",
  "cutting edge",
  "self-starter",
  "revolutionized",
  "spearheaded",
  "orchestrated",
  "team player",
  "world-class",
  "synergized",
  "hardworking",
  "go-getter",
  "value-add",
  "leveraged",
  "utilizing",
  "utilized",
  "tapestry",
  "dynamic",
  "synergy",
  "utilize",
  "delved",
];

const PASSIVE_DUTY_PHRASES: readonly string[] = [
  "duties included",
  "duties include",
  "responsible for",
  "participated in",
  "assisted with",
  "assisted in",
  "helped with",
  "in charge of",
  "tasked with",
  "worked on",
];

const VAGUE_IMPACT_PHRASES: readonly string[] = [
  "enhanced user experience",
  "improved performance",
  "increased efficiency",
  "streamlined processes",
  "optimized workflows",
  "delivered excellence",
  "improved reliability",
  "boosted revenue",
  "reduced latency",
  "scaled systems",
  "drove impact",
  "drove growth",
];

const CONCRETE_EVIDENCE_RE =
  /(?:\d+(?:[.,]\d+)?%|\$\s?\d+|\d+\s?(?:x|ms|sec|mins?|hrs?|hours?|days?|weeks?|months?|users?|customers?|reqs?|rps|qps|k|m|b|tb|gb|mb|engineers?|teams?|services?)\b|\bfrom\s+\S+\s+to\s+\S+|\b(?:p50|p95|p99|sla|slo|arr|mrr|dau|mau)\b)/i;

const PERCENT_TOKEN_RE = /\b\d+(?:[.,]\d+)?%/;
const ANCHOR_CONTEXT_RE =
  /\b(?:from|to|before|baseline|vs|versus|across|over|among|of|within|under|above|below)\b/i;

function escapeRegExp(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findMatchedPhrases(text: string, dictionary: readonly string[]): string[] {
  const hits: string[] = [];
  for (const phrase of dictionary) {
    const pattern = new RegExp(`\\b${escapeRegExp(phrase)}\\b`, "i");
    if (pattern.test(text)) {
      hits.push(phrase);
    }
  }
  return hits;
}

function findPassiveDutyHits(text: string): string[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/^[\s*\u2022-]+/, "").trim())
    .filter(Boolean);
  const hits: string[] = [];
  for (const line of lines) {
    const lower = line.toLowerCase();
    for (const prefix of PASSIVE_DUTY_PHRASES) {
      if (lower.startsWith(prefix) && !hits.includes(prefix)) {
        hits.push(prefix);
      }
    }
  }
  return hits;
}

function collectDiagnosticSignals(text: string): {
  reasons: SlopIssueKind[];
  matchedPhrases: string[];
  weaknessScore: number;
} {
  const clicheHits = findMatchedPhrases(text, CLICHE_PHRASES);
  const passiveHits = findPassiveDutyHits(text);
  const hasConcrete = CONCRETE_EVIDENCE_RE.test(text);
  const vagueHits = hasConcrete ? [] : findMatchedPhrases(text, VAGUE_IMPACT_PHRASES);
  const unanchoredPercent =
    PERCENT_TOKEN_RE.test(text) && !ANCHOR_CONTEXT_RE.test(text);

  const reasons: SlopIssueKind[] = [];
  if (clicheHits.length > 0) reasons.push("cliche");
  if (passiveHits.length > 0) reasons.push("passive_duty");
  if (vagueHits.length > 0) reasons.push("vague_impact");
  if (unanchoredPercent) reasons.push("unanchored_metric");

  const matchedPhrases = Array.from(
    new Set([...clicheHits, ...passiveHits, ...vagueHits]),
  ).slice(0, 6);

  const rawWeakness =
    clicheHits.length * 24 +
    passiveHits.length * 22 +
    vagueHits.length * 26 +
    (unanchoredPercent ? 14 : 0);

  return {
    reasons,
    matchedPhrases,
    weaknessScore: Math.min(100, Math.max(15, rawWeakness)),
  };
}

function diagnoseDescriptionItem(params: {
  itemId: string;
  sectionId: string;
  sectionTitle: string;
  text: string;
}): BulletDiagnostic | null {
  const { itemId, sectionId, sectionTitle, text } = params;
  const { reasons, matchedPhrases, weaknessScore } = collectDiagnosticSignals(text);
  if (reasons.length === 0) return null;

  const hasHighSeverityReason =
    reasons.includes("cliche") || reasons.includes("vague_impact");
  const severity: "high" | "medium" =
    weaknessScore >= 40 || hasHighSeverityReason ? "high" : "medium";

  return {
    itemId,
    sectionId,
    sectionTitle,
    text,
    reasons,
    matchedPhrases,
    severity,
    weaknessScore,
  };
}

function computeSignalScore(
  totalItemCount: number,
  concreteCount: number,
  diagnostics: BulletDiagnostic[],
): number {
  if (totalItemCount === 0) return 100;
  if (diagnostics.length === 0) {
    const concreteRatio = concreteCount / totalItemCount;
    return concreteRatio >= 0.5 ? 100 : 94;
  }
  const avgWeakness =
    diagnostics.reduce((acc, item) => acc + item.weaknessScore, 0) / totalItemCount;
  return Math.max(12, Math.min(95, Math.round(100 - avgWeakness * 1.15)));
}

export function scanResumeForSlop(resume: Resume): ResumeSignalAudit {
  let totalItemCount = 0;
  let concreteCount = 0;
  const diagnostics: BulletDiagnostic[] = [];

  for (const section of resume.sections) {
    if (!section.visible) continue;
    for (const item of section.content.items) {
      if (!item.visible || item.type !== "description") continue;
      const text = item.value.trim();
      if (text.length < 15) continue;
      totalItemCount += 1;
      if (CONCRETE_EVIDENCE_RE.test(text)) concreteCount += 1;
      const diagnostic = diagnoseDescriptionItem({
        itemId: item.id,
        sectionId: section.id,
        sectionTitle: section.title,
        text,
      });
      if (diagnostic) diagnostics.push(diagnostic);
    }
  }

  diagnostics.sort((a, b) => b.weaknessScore - a.weaknessScore);

  return {
    signalScore: computeSignalScore(totalItemCount, concreteCount, diagnostics),
    weakItemCount: diagnostics.length,
    totalItemCount,
    clicheCount: diagnostics.filter((d) => d.reasons.includes("cliche")).length,
    vagueImpactCount: diagnostics.filter((d) => d.reasons.includes("vague_impact")).length,
    passiveDutyCount: diagnostics.filter((d) => d.reasons.includes("passive_duty")).length,
    unanchoredMetricCount: diagnostics.filter((d) => d.reasons.includes("unanchored_metric")).length,
    diagnostics,
  };
}
