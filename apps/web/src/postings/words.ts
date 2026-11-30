import type { T } from "../i18n/t";
import type { FailCode } from "./boards";
import type { SkillId } from "./skills";

/** The catalogue words that depend on a code. */
export const failWord = (t: T, c: FailCode): string =>
  t(`postings.fail.${c}`);

export const skillWord = (t: T, id: SkillId): string =>
  t(`postings.skill.${id}`);

/** "a, b and c" is language-specific; a comma list is plain in both. */
export const listWord = (t: T, ids: readonly SkillId[], lang: "en" | "ar")
  : string => ids.map((i) => skillWord(t, i))
  .join(lang === "ar" ? "، " : ", ");
