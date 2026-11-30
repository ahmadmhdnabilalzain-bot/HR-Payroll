import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { engageView } from "./model";
import { categoryWord } from "./words";
import type { EngageAction } from "./state";

/**
 * The audit line for every Engagement step: who did what to which
 * survey or post. Never an answer, never a message: the trail is read by
 * roles that may not see them. An anonymous survey's line says that a
 * person answered, as every survey's does, and nothing of what was
 * said; the answer itself is stored with the team only (state.ts).
 */
export function engageAudit(a: EngageAction, c: AuditCtx)
  : AuditAddition | null {
  const v = engageView(c.d, c.s);
  const nm = (id: string): string => c.d.people.person(id)?.name.en ?? id;
  const sv = (id: string, label?: string): AuditAddition["subject"] =>
    ({ kind: "survey", id, label: label ?? v.survey(id)?.def.title ??
      "Survey" });
  const kd = (id: string): AuditAddition["subject"] =>
    ({ kind: "recognition", id, label: "Recognition post" });
  switch (a.type) {
    case "engage-survey": return c.make(`people.survey-${a.op}`, "people",
      sv(a.def.id, a.def.title), a.op === "save"
        ? `${c.who} saved the survey "${a.def.title}" as a draft.`
        : a.op === "publish" ? `${c.who} published the survey ` +
          `"${a.def.title}" for ${a.def.opensOn} to ${a.def.closesOn}.`
          : `${c.who} closed the survey "${a.def.title}".`);
    case "engage-answer": return c.make("people.survey-answered", "people",
      sv(a.surveyId), `${c.who} answered a survey.`);
    case "engage-kudo": return c.make("people.recognition-given", "people",
      kd(`kd-new-${String(c.s.engage.next)}`), `${c.who} gave recognition ` +
      `to ${nm(a.kudo.to)} for ${categoryWord(a.kudo.category)}.`);
    case "engage-hide": return c.make("people.recognition-hidden",
      "people", kd(a.id), `${c.who} hid a recognition post. Reason: ` +
      `${a.hidden.reason}`);
    case "engage-unhide": return c.make("people.recognition-restored",
      "people", kd(a.id), `${c.who} restored a hidden recognition post.`);
  }
}
