// NEEDS NATIVE REVIEW: the Arabic text that rows carry is authored by
// Claude and checked by the advisor method, not native reviewed.
import type { Lang } from "../../i18n/types";

/**
 * Rows a module adds to the bell and To-do (kernel/define.ts) may carry
 * an Arabic wording beside the English one. Screens pick it here, so a
 * row without one reads in English (as the older providers' rows do).
 */
export interface ArText { title: string; text: string }

export interface Wording { title: string; ar?: ArText | undefined }

export const titleIn = (x: Wording, lang: Lang): string =>
  lang === "ar" && x.ar !== undefined ? x.ar.title : x.title;

/** The body of a note, or the detail of a task. */
export const textIn = (x: Wording & { ar?: ArText | undefined },
  fallback: string, lang: Lang): string =>
  lang === "ar" && x.ar !== undefined ? x.ar.text : fallback;
