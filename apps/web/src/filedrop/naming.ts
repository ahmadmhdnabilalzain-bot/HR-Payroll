import {
  MAX_NAME,
  TOKENS,
  type FileVars,
  type NameResult,
} from "./model";

/**
 * File names for a drop: a pattern such as "{report}-{date}-{seq}.{ext}"
 * filled from the vars. Only the four tokens are known; any other token
 * or a stray brace refuses the whole pattern. The result is lowercase,
 * uses only a-z 0-9 - _ and dots, and is at most 80 characters.
 */
const TOKEN = /\{([^{}]*)\}/g;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

const REFUSED: NameResult = {
  ok: false,
  problems: [{ code: "pattern-invalid", field: "namePattern" }],
};

function isToken(key: string): key is (typeof TOKENS)[number] {
  return (TOKENS as readonly string[]).includes(key);
}

function hasStrayBrace(pattern: string): boolean {
  return /[{}]/.test(pattern.replace(TOKEN, ""));
}

function varsOk(vars: FileVars): boolean {
  return ISO_DAY.test(vars.date) &&
    Number.isInteger(vars.seq) && vars.seq >= 0 && vars.seq <= 999;
}

/** Lowercase, spaces and other characters become hyphens, 80 at most. */
function clean(text: string): string {
  return text.toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/\.{2,}/g, ".")
    .replace(/^[.-]+/, "")
    .slice(0, MAX_NAME)
    .replace(/[.-]+$/, "");
}

export function fileName(pattern: string, vars: FileVars): NameResult {
  if (typeof pattern !== "string" || hasStrayBrace(pattern)) return REFUSED;
  if (!varsOk(vars)) return REFUSED;
  let unknown = false;
  const filled = pattern.replace(TOKEN, (_whole: string, key: string) => {
    if (!isToken(key)) {
      unknown = true;
      return "";
    }
    return key === "seq"
      ? String(vars.seq).padStart(3, "0")
      : String(vars[key]);
  });
  if (unknown) return REFUSED;
  const name = clean(filled);
  return name === "" ? REFUSED : { ok: true, name };
}
