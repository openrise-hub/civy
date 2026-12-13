import type { Resume } from "@/types/resume";

export interface BulletDiffSuggestion {
  id: string;
  sectionId: string;
  sectionTitle: string;
  itemId: string;
  lineIndex: number;
  original: string;
  suggested: string;
  similarity: number;
}

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "into", "over", "your",
  "have", "were", "been", "using", "across", "within", "through", "about",
]);

function normalizeLine(line: string): string {
  return line.replace(/^[-•*]\s+/, "").trim();
}

function tokenize(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s%$]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  return new Set(words);
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const word of a) {
    if (b.has(word)) shared += 1;
  }
  return shared / (a.size + b.size - shared);
}

interface SourceBullet {
  sectionId: string;
  sectionTitle: string;
  itemId: string;
  lineIndex: number;
  rawLine: string;
  clean: string;
  tokens: Set<string>;
}

function extractSourceBullets(resume: Resume): SourceBullet[] {
  const results: SourceBullet[] = [];
  for (const section of resume.sections) {
    if (!section.visible) continue;
    for (const item of section.content.items) {
      if (!item.visible || item.type !== "description") continue;
      const lines = item.value.split("\n");
      lines.forEach((rawLine, lineIndex) => {
        const clean = normalizeLine(rawLine);
        if (clean.length < 18) return;
        results.push({
          sectionId: section.id,
          sectionTitle: section.title,
          itemId: item.id,
          lineIndex,
          rawLine,
          clean,
          tokens: tokenize(clean),
        });
      });
    }
  }
  return results;
}

export function computeBulletDiffs(
  resume: Resume,
  rewrittenResume: string,
  maxSuggestions = 8,
): BulletDiffSuggestion[] {
  const sources = extractSourceBullets(resume);
  const candidates = rewrittenResume
    .split("\n")
    .map(normalizeLine)
    .filter((line) => line.length >= 18);

  if (sources.length === 0 || candidates.length === 0) return [];

  const usedCandidates = new Set<number>();
  const diffs: BulletDiffSuggestion[] = [];

  for (const src of sources) {
    let bestIdx = -1;
    let bestScore = 0;

    candidates.forEach((cand, idx) => {
      if (usedCandidates.has(idx)) return;
      if (cand.toLowerCase() === src.clean.toLowerCase()) return;
      const score = jaccardSimilarity(src.tokens, tokenize(cand));
      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    });

    const matched = bestIdx >= 0 ? candidates[bestIdx] : undefined;
    if (matched && bestScore >= 0.22 && bestScore < 0.96) {
      usedCandidates.add(bestIdx);
      const prefix = /^[-•*]\s+/.test(src.rawLine) ? "- " : "";
      diffs.push({
        id: `${src.itemId}:${String(src.lineIndex)}`,
        sectionId: src.sectionId,
        sectionTitle: src.sectionTitle,
        itemId: src.itemId,
        lineIndex: src.lineIndex,
        original: src.clean,
        suggested: `${prefix}${matched}`,
        similarity: bestScore,
      });
    }
  }

  return diffs.sort((a, b) => b.similarity - a.similarity).slice(0, maxSuggestions);
}

export function applyBulletDiffLine(
  originalText: string,
  lineIndex: number,
  replacement: string,
): string {
  const lines = originalText.split("\n");
  if (lineIndex < 0 || lineIndex >= lines.length) return originalText;
  lines[lineIndex] = replacement;
  return lines.join("\n");
}
