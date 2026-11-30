import type { DemoData } from "../demo/data/types";
import type { JobPost } from "../demo/recruiting-state";
import type { DemoState } from "../demo/state";
import { candViews, postOf } from "../recruiting/log";
import { reqViews } from "../recruiting/reqs";

/**
 * The career page's data, pure. A vacancy is an open requisition that
 * HR marked as published and whose closing date has not passed. The
 * page shows the job post and nothing about pay, and nothing about the
 * hiring manager or the budget.
 */
export interface Vacancy {
  key: string;
  title: string;
  departmentText: string;
  place: string;
  post: JobPost;
}

export function vacancies(d: DemoData, s: DemoState): Vacancy[] {
  const today = d.hiring.asOf;
  return reqViews(d, s).filter((r) => r.status === "open")
    .flatMap((r): Vacancy[] => {
      const p = postOf(d, s, r);
      if (!p.published) return [];
      if (p.post.closing !== "" && p.post.closing < today) return [];
      return [{ key: r.key, title: p.post.title,
        departmentText: r.departmentText, place: p.post.place || r.place,
        post: p.post }];
    });
}

export const vacancyOf = (d: DemoData, s: DemoState, key: string)
  : Vacancy | null => vacancies(d, s).find((v) => v.key === key) ?? null;

export interface Form { name: string; email: string; phone: string;
  note: string; cv: string; consent: boolean }

export const EMPTY: Form = { name: "", email: "", phone: "", note: "",
  cv: "", consent: false };

export const LIMITS = { name: 80, note: 300, cv: 3000 } as const;

export type Problem = "name" | "email" | "phone" | "consent" | "long" |
  "duplicate";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[+0-9 ()-]{6,20}$/;

/** What is wrong with the form, in the order it is filled. */
export function problems(f: Form, d: DemoData, s: DemoState, key: string)
  : Problem[] {
  const out: Problem[] = [];
  if (f.name.trim().length < 2) out.push("name");
  if (!EMAIL.test(f.email.trim())) out.push("email");
  if (f.phone.trim() !== "" && !PHONE.test(f.phone.trim())) {
    out.push("phone");
  }
  if (f.name.length > LIMITS.name || f.note.length > LIMITS.note ||
    f.cv.length > LIMITS.cv) out.push("long");
  if (!f.consent) out.push("consent");
  const mail = f.email.trim().toLowerCase();
  if (EMAIL.test(mail) && candViews(d, s).some((c) =>
    c.requisitionId === key && c.email.toLowerCase() === mail)) {
    out.push("duplicate");
  }
  return out;
}

export const careersHref = (key?: string): string =>
  key === undefined ? "#/careers" : `#/careers/${encodeURIComponent(key)}`;
