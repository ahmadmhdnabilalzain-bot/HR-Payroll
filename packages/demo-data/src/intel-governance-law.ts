import { AS_OF } from "./calendar";
import { askPolicies, policyById, type PolicyHit } from "./wpe-policies";

/**
 * Idea 7 (spec 7): the handbook law-change watch. A list of official
 * sources (URLs are DATA, taken from the 29 Nov research note's source
 * list; a partial address is marked partial and must be completed by a
 * person), a manual "check now" that fetches NOTHING, an import of a
 * change note, and a SUGGESTED redline against the stored policy text.
 * The product writes no law text: the new wording is typed by the user.
 * Nothing here publishes anything or changes a stored policy.
 */

export interface LawSource {
  id: string;
  body: string;
  title: string;
  url: string;
  /** True when the research note holds only part of the address. */
  partial: boolean;
  /** The research note's source number. */
  note: string;
  /** What the note last read from it (date), a fact of the note. */
  readOn: string;
}

export const LAW_SOURCES: readonly LawSource[] = [
  { id: "src-leg-33", body: "UAE legislation portal",
    title: "Federal Decree-Law 33/2021 (labour relations)",
    url: "https://uaelegislation.gov.ae/en/legislations/1541",
    partial: false, note: "S4", readOn: "2026-11-29" },
  { id: "src-leg-er", body: "UAE legislation portal",
    title: "Executive Regulation of the labour law",
    url: "https://uaelegislation.gov.ae/en/legislations/1547",
    partial: false, note: "S5", readOn: "2026-11-29" },
  { id: "src-mohre-340", body: "MOHRE",
    title: "Ministerial Resolution 340 of 2026 (wage protection)",
    url: "https://www.mohre.gov.ae/assets/download/1f19ab7b/" +
      "Ministerial%20Resolution%20No.%200340%20of%202026.pdf.aspx",
    partial: false, note: "S17", readOn: "2026-11-29" },
  { id: "src-mohre-news", body: "MOHRE",
    title: "News and announcements (working hours, notices)",
    url: "https://mohre.gov.ae/en/media-center/news/",
    partial: true, note: "S19", readOn: "2026-11-29" },
  { id: "src-fta", body: "Federal Tax Authority",
    title: "Tax guidance for natural persons and businesses",
    url: "https://tax.gov.ae/", partial: true, note: "S22",
    readOn: "2026-11-29" },
  { id: "src-cbuae", body: "Central Bank rulebook",
    title: "CBUAE rulebook (regulations and standards)",
    url: "https://rulebook.centralbank.ae/en/rulebook/", partial: true,
    note: "S11 to S15, S24 to S26", readOn: "2026-11-29" },
];

/** The port a real implementation fills (a backend job, not a browser). */
export interface LawSourceFetcher {
  /** Reads one source and returns what changed since `since`. */
  changesSince(source: LawSource, since: string): Promise<ChangeNote[]>;
}

export interface ChangeNote {
  title: string;
  link: string;
  /** ISO publication date. */
  published: string;
  policyId: string;
  /** The words of the source that the person pasted. */
  quote: string;
}

export const CHECK_NOW_NOTE = "A person checked the source. The demo " +
  "fetched nothing: reading a website is a backend job, and a browser " +
  "page must not do it.";

export function noteProblem(n: Partial<ChangeNote>): string | null {
  if ((n.title ?? "").trim().length < 4) return "Give the change a title.";
  if (!/^https?:\/\/\S+\.\S+/.test((n.link ?? "").trim())) {
    return "Paste the link to the official page (it starts with https).";
  }
  const d = n.published ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d > AS_OF) {
    return "The publication date is missing or after today.";
  }
  if (policyById(n.policyId ?? "") === null) {
    return "Pick the policy this affects.";
  }
  if ((n.quote ?? "").trim().length < 20) {
    return "Paste the source's own words (at least 20 characters). The " +
      "product never writes the law.";
  }
  return null;
}

/** Sections that share words with the pasted quote, best first. */
export const suggestSections = (quote: string): PolicyHit[] =>
  askPolicies(quote).hits;

export interface DiffPart { type: "same" | "del" | "add"; text: string }

/** Word by word comparison (longest common run), old against new. */
export function redline(oldText: string, newText: string): DiffPart[] {
  const a = oldText.split(/\s+/).filter((x) => x !== "");
  const b = newText.split(/\s+/).filter((x) => x !== "");
  const dp: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      dp[i]![j] = a[i] === b[j] ? dp[i + 1]![j + 1]! + 1
        : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
    }
  }
  const out: DiffPart[] = [];
  const push = (type: DiffPart["type"], text: string): void => {
    const last = out.at(-1);
    if (last !== undefined && last.type === type) last.text += ` ${text}`;
    else out.push({ type, text });
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      push("same", a[i]!); i++; j++;
    } else if (j < b.length && (i === a.length ||
      dp[i]![j + 1]! >= dp[i + 1]![j]!)) {
      push("add", b[j]!); j++;
    } else {
      push("del", a[i]!); i++;
    }
  }
  return out;
}

export const REDLINE_NOTE = "This is a suggestion for a person to " +
  "judge. It is not published, it does not change the stored policy, " +
  "and it is not a legal opinion.";
