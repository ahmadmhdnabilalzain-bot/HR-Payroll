import type { Entity, Letterhead, PayCalendar } from "./types";

/** What the profile form holds while a person types (all text). */
export interface Draft {
  cut: string; pay: string;
  l1en: string; l1ar: string; l2en: string; l2ar: string;
  phone: string; email: string; fen: string; far: string;
}

export const draftOf = (e: Entity): Draft => ({
  cut: String(e.calendar.cutOffDay), pay: String(e.calendar.payDay),
  l1en: e.letterhead.line1.en, l1ar: e.letterhead.line1.ar,
  l2en: e.letterhead.line2.en, l2ar: e.letterhead.line2.ar,
  phone: e.letterhead.phone, email: e.letterhead.email,
  fen: e.letterhead.footer.en, far: e.letterhead.footer.ar });

const day = (v: string): number | null => {
  const n = Number(v.trim());
  return /^\d{1,2}$/.test(v.trim()) && n >= 1 && n <= 28 ? n : null;
};

export type Read =
  | { ok: true; calendar: PayCalendar; letterhead: Letterhead }
  | { ok: false; why: "a.pf.badDay" | "a.pf.noLine" };

/** The draft as the record the reducer saves, or why it cannot be. */
export function readDraft(d: Draft): Read {
  const cutOffDay = day(d.cut);
  const payDay = day(d.pay);
  if (cutOffDay === null || payDay === null) {
    return { ok: false, why: "a.pf.badDay" };
  }
  const t = (v: string): string => v.replace(/\s+/g, " ").trim();
  if (t(d.l1en) === "" || t(d.l1ar) === "") {
    return { ok: false, why: "a.pf.noLine" };
  }
  return { ok: true, calendar: { cutOffDay, payDay },
    letterhead: { line1: { en: t(d.l1en), ar: t(d.l1ar) },
      line2: { en: t(d.l2en), ar: t(d.l2ar) }, phone: t(d.phone),
      email: t(d.email), footer: { en: t(d.fen), ar: t(d.far) } } };
}
