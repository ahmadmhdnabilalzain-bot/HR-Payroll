import { count, type Explanation } from "../components/explain";
import { audienceOf, keyOf, ownPeople, planSend } from "./calc";
import type { MktSegment } from "./model";
import type { AudiencePerson } from "./ports";
import type { Mkt } from "./useMarketing";
import type { WordKey } from "./words";

/** What decides who a segment holds (a saved segment or a draft). */
export type SegShape = Pick<MktSegment, "base" | "leadState" | "source" |
  "needEmail" | "needPhone">;

export const baseWord = (b: SegShape["base"]): WordKey =>
  `core.seg.${b}` as WordKey;

/** Who the segment holds right now (CRM through the port). */
export const peopleOf = (m: Mkt, seg: SegShape): AudiencePerson[] =>
  audienceOf({ id: "", name: "", nameAr: "", owner: "", on: "", ...seg },
    m.crmPeople, ownPeople(m.w));

export interface Reach { email: number; message: number }

/** Who a send on each channel would reach (consent and address). */
export function reachOf(m: Mkt, people: readonly AudiencePerson[]): Reach {
  const n = (ch: "email" | "message"): number =>
    planSend(people, ch, m.w.consents).filter((r) =>
      r.status === "delivered").length;
  return { email: n("email"), message: n("message") };
}

/** The filter in words, or "everyone in the base". */
export function filterSummary(m: Mkt, seg: SegShape): string {
  const { say } = m;
  const parts: string[] = [];
  if (seg.leadState !== "") {
    parts.push(say("aud.f.state", { v: say(`core.ls.${seg.leadState}` as
      WordKey) }));
  }
  if (seg.source !== "") parts.push(say("aud.f.source", { v: seg.source }));
  if (seg.needEmail) parts.push(say("aud.f.email"));
  if (seg.needPhone) parts.push(say("aud.f.phone"));
  return parts.length === 0 ? say("aud.seg.anyone") : parts.join(", ");
}

/** The working of an audience count: the base, then each filter. */
export function audienceExplain(m: Mkt, id: string, seg: SegShape,
  subject: string): Explanation {
  const { say } = m;
  const base = say(baseWord(seg.base));
  const all = seg.base === "own" ? ownPeople(m.w)
    : m.crmPeople.filter((p) => p.origin === (seg.base === "crm-leads"
      ? "crm-lead" : "crm-contact"));
  const n = (k: number): string => say("aud.ex.count", { n: k });
  let rest = all;
  const steps = [{ text: say("aud.ex.step.base", { base }),
    value: count(rest.length, n(rest.length)) }];
  const keep = (label: string, f: (p: AudiencePerson) => boolean): void => {
    rest = rest.filter(f);
    steps.push({ text: label, value: count(rest.length, n(rest.length)) });
  };
  if (seg.leadState !== "") {
    keep(say("aud.ex.step.state", { v: say(`core.ls.${seg.leadState}` as
      WordKey) }), (p) => p.leadState === seg.leadState);
  }
  if (seg.source !== "") {
    keep(say("aud.ex.step.source", { v: seg.source }),
      (p) => p.source === seg.source);
  }
  if (seg.needEmail) keep(say("aud.ex.step.email"), (p) => p.email !== "");
  if (seg.needPhone) keep(say("aud.ex.step.phone"), (p) => p.phone !== "");
  steps.push({ text: say("aud.ex.step.total"),
    value: count(rest.length, n(rest.length)) });
  return {
    id, title: say("aud.ex.title"), subject,
    summary: say("aud.ex.summary"),
    result: { label: say("aud.ex.result"),
      value: count(rest.length, n(rest.length)) },
    inputs: [{ label: say("aud.ex.base", { base }),
      value: count(all.length, n(all.length)),
      from: say("aud.ex.baseFrom") }],
    rules: [{ text: say("aud.ex.rule"), status: "convention",
      statusLabel: null, citation: say("aud.ex.cite") }],
    steps, notComputed: [say("aud.ex.left"), seg.base === "own" ? ""
      : m.crmOn ? "" : say("aud.crmOff")].filter((x) => x !== ""),
    scope: say("aud.ex.scope"),
  };
}

/** A person's name from any consent key (e-mail or phone digits). */
export function nameByKey(m: Mkt): (key: string) => string {
  const map = new Map<string, string>();
  for (const p of [...m.crmPeople, ...ownPeople(m.w)]) {
    for (const ch of ["email", "message"] as const) {
      const k = keyOf(p, ch);
      if (k !== "" && !map.has(k)) map.set(k, p.name);
    }
  }
  return (k) => map.get(k) ?? k;
}
