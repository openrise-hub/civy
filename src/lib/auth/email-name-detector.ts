import {
  HANDLE_AND_SLANG_WORDS,
  KNOWN_GIVEN_NAMES,
  KNOWN_SURNAMES,
  PROFANITY_EXACT_TOKENS,
  PROFANITY_ROOTS,
  ROLE_AND_SYSTEM_LOCAL_PARTS,
  SURNAME_PARTICLES,
} from "./name-lexicon";

export interface DetectedPersonName {
  fullName: string;
  confidence: "high" | "medium";
  source: "signup-input" | "email";
}

const LEET_CHAR_MAP: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "$": "s",
  "@": "a",
};

const LEET_MATCH = /[013457$@]/g;
const DIACRITIC_MATCH = /\p{Diacritic}/gu;
const SEPARATOR_SPLIT_MATCH = /[^a-z0-9]+/;
const THREE_REPEAT_REPLACE = /(.)\1{2,}/g;
const THREE_REPEAT_TEST = /(.)\1{2,}/;
const FOUR_CONSONANTS_MATCH = /[bcdfghjklmnpqrstvwxz]{4,}/;
const VOWEL_MATCH = /[aeiouy]/;
const VALID_DISPLAY_NAME_MATCH = /^[\p{L}\s'.-]+$/u;

function normalizeAscii(value: string): string {
  return value.normalize("NFD").replace(DIACRITIC_MATCH, "").toLowerCase();
}

function unmaskLeet(value: string): string {
  return value.replace(LEET_MATCH, (ch) => LEET_CHAR_MAP[ch] ?? ch);
}

function collapseTriples(value: string): string {
  return value.replace(THREE_REPEAT_REPLACE, "$1");
}

function hasUnsafeToken(tokens: readonly string[]): boolean {
  for (const token of tokens) {
    const plain = collapseTriples(token);
    const unmasked = collapseTriples(unmaskLeet(token));
    if (PROFANITY_EXACT_TOKENS.has(plain) || PROFANITY_EXACT_TOKENS.has(unmasked)) {
      return true;
    }
  }
  return false;
}

export function isUnsafeOrProfane(raw: string): boolean {
  const ascii = normalizeAscii(raw);
  if (!ascii) return false;

  const splitTokens = ascii.split(SEPARATOR_SPLIT_MATCH).filter((part) => part.length > 0);
  if (hasUnsafeToken(splitTokens)) return true;

  const compact = ascii.replace(/[^a-z0-9$@]/g, "");
  const variants = [compact, collapseTriples(compact), collapseTriples(unmaskLeet(compact))];

  for (const variant of variants) {
    if (PROFANITY_ROOTS.some((root) => variant.includes(root))) {
      return true;
    }
  }
  return false;
}

function formatSingleWord(word: string): string {
  if (!word) return "";
  if (word.length === 1) return `${word.toUpperCase()}.`;
  if (word.startsWith("mc") && word.length > 3) {
    return `Mc${word.charAt(2).toUpperCase()}${word.slice(3)}`;
  }
  if (word.startsWith("o'") && word.length > 3) {
    return `O'${word.charAt(2).toUpperCase()}${word.slice(3)}`;
  }
  return `${word.charAt(0).toUpperCase()}${word.slice(1)}`;
}

function formatNameParts(tokens: readonly string[]): string {
  return tokens
    .map((token, idx) => {
      const isMiddle = idx > 0 && idx < tokens.length - 1;
      if (isMiddle && SURNAME_PARTICLES.has(token)) {
        return token;
      }
      return formatSingleWord(token);
    })
    .join(" ");
}

function isPlausibleNameWord(token: string): boolean {
  if (token.length < 2 || token.length > 16) return false;
  if (!/^[a-z]+$/.test(token)) return false;
  if (HANDLE_AND_SLANG_WORDS.has(token) || ROLE_AND_SYSTEM_LOCAL_PARTS.has(token)) return false;
  if (THREE_REPEAT_TEST.test(token)) return false;
  if (FOUR_CONSONANTS_MATCH.test(token)) return false;
  if (!VOWEL_MATCH.test(token)) return false;

  const vowelCount = token.split("").filter((ch) => VOWEL_MATCH.test(ch)).length;
  const ratio = vowelCount / token.length;
  return ratio >= 0.18 && ratio <= 0.8;
}

function extractLocalPart(email: string): string | null {
  const atIndex = email.indexOf("@");
  if (atIndex < 1) return null;
  const rawLocal = email.slice(0, atIndex).trim();
  const plusIndex = rawLocal.indexOf("+");
  const stripped = plusIndex > 0 ? rawLocal.slice(0, plusIndex) : rawLocal;
  if (stripped.length < 2 || stripped.length > 48) return null;
  return stripped;
}

function tokenizeLocalPart(rawLocal: string): string[] | null {
  if (/^\d/.test(rawLocal) || /[a-z]\d+[a-z]/i.test(rawLocal)) return null;

  const withoutTrailingDigits = rawLocal.replace(/\d+$/, "");
  if (withoutTrailingDigits.length < 2) return null;

  const camelExpanded = withoutTrailingDigits
    .replace(/([a-z])([A-Z])/g, "$1.$2")
    .normalize("NFD")
    .replace(DIACRITIC_MATCH, "")
    .toLowerCase();

  if (/\d/.test(camelExpanded)) return null;

  const rawTokens = camelExpanded.split(/[._-]+/).filter((t) => t.length > 0);
  if (rawTokens.length === 0 || rawTokens.length > 4) return null;
  if (rawTokens.some((t) => !/^[a-z]+$/.test(t))) return null;
  return rawTokens;
}

function detectSingleTokenName(token: string): DetectedPersonName | null {
  if (HANDLE_AND_SLANG_WORDS.has(token) || ROLE_AND_SYSTEM_LOCAL_PARTS.has(token)) {
    return null;
  }

  for (let i = 3; i <= token.length - 3; i += 1) {
    const left = token.slice(0, i);
    const right = token.slice(i);
    if (KNOWN_GIVEN_NAMES.has(left) && KNOWN_SURNAMES.has(right)) {
      return {
        fullName: formatNameParts([left, right]),
        confidence: "high",
        source: "email",
      };
    }
  }

  if (token.length >= 3 && KNOWN_GIVEN_NAMES.has(token)) {
    return {
      fullName: formatSingleWord(token),
      confidence: "medium",
      source: "email",
    };
  }

  return null;
}

function countLexiconHits(tokens: readonly string[]): { knownCount: number; nonParticleCount: number } {
  let knownCount = 0;
  let nonParticleCount = 0;

  for (let idx = 0; idx < tokens.length; idx += 1) {
    const token = tokens[idx];
    if (!token) continue;
    const isMiddleParticle = idx > 0 && idx < tokens.length - 1 && SURNAME_PARTICLES.has(token);
    if (isMiddleParticle) continue;
    nonParticleCount += 1;
    if (KNOWN_GIVEN_NAMES.has(token) || KNOWN_SURNAMES.has(token)) {
      knownCount += 1;
    }
  }
  return { knownCount, nonParticleCount };
}

function isKnownLexiconToken(token: string): boolean {
  return KNOWN_GIVEN_NAMES.has(token) || KNOWN_SURNAMES.has(token);
}

function isMultiTokenValid(
  token: string,
  idx: number,
  total: number,
  hasKnownHit: boolean,
): boolean {
  const isEdge = idx === 0 || idx === total - 1;
  if (SURNAME_PARTICLES.has(token)) {
    return isEdge ? isKnownLexiconToken(token) : true;
  }
  if (HANDLE_AND_SLANG_WORDS.has(token) || ROLE_AND_SYSTEM_LOCAL_PARTS.has(token)) {
    return false;
  }
  if (token.length === 1) {
    return hasKnownHit && isEdge;
  }
  return isKnownLexiconToken(token) || isPlausibleNameWord(token);
}

function validateMultiTokens(tokens: readonly string[], hasKnownHit: boolean): boolean {
  for (let idx = 0; idx < tokens.length; idx += 1) {
    const token = tokens[idx];
    if (!token || !isMultiTokenValid(token, idx, tokens.length, hasKnownHit)) {
      return false;
    }
  }
  return true;
}

function detectMultiTokenName(tokens: readonly string[]): DetectedPersonName | null {
  const { knownCount, nonParticleCount } = countLexiconHits(tokens);
  if (nonParticleCount === 0 || knownCount === 0) return null;
  if (!validateMultiTokens(tokens, knownCount > 0)) return null;

  return {
    fullName: formatNameParts(tokens),
    confidence: "high",
    source: "email",
  };
}

export function sanitizeDisplayNameInput(raw: string): DetectedPersonName | null {
  const normalizedSpaces = raw.trim().replace(/\s+/g, " ");
  if (normalizedSpaces.length < 2 || normalizedSpaces.length > 64) return null;
  if (!VALID_DISPLAY_NAME_MATCH.test(normalizedSpaces)) return null;
  if (isUnsafeOrProfane(normalizedSpaces)) return null;

  const words = normalizedSpaces.split(" ");
  if (words.some((w) => HANDLE_AND_SLANG_WORDS.has(normalizeAscii(w)))) return null;

  return {
    fullName: normalizedSpaces,
    confidence: "high",
    source: "signup-input",
  };
}

export function detectNameFromEmail(email: string): DetectedPersonName | null {
  const rawLocal = extractLocalPart(email);
  if (!rawLocal) return null;

  const asciiLocal = normalizeAscii(rawLocal);
  if (ROLE_AND_SYSTEM_LOCAL_PARTS.has(asciiLocal)) return null;
  if (isUnsafeOrProfane(rawLocal)) return null;

  const tokens = tokenizeLocalPart(rawLocal);
  if (!tokens) return null;

  if (tokens.length === 1) {
    const single = tokens[0];
    return single ? detectSingleTokenName(single) : null;
  }

  return detectMultiTokenName(tokens);
}

export function resolveShowcasePersonName(input: {
  activeTab: "signin" | "signup";
  displayName: string;
  email: string;
}): DetectedPersonName | null {
  if (input.activeTab === "signup" && input.displayName.trim().length > 0) {
    return sanitizeDisplayNameInput(input.displayName);
  }
  return detectNameFromEmail(input.email);
}
