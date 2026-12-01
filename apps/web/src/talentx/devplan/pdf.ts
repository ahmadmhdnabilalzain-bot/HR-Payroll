import type { PdfDoc, PdfSection, PdfSigner } from "../../pdf";
import { stageOf, type Plan } from "./model";
import type { DevApi } from "./use";

const key = (prefix: string, v: string): string =>
  `${prefix}_${v.replace(/-/g, "_")}`;

/**
 * A development plan as a PDF (the shared writer, no library): goals,
 * skills to grow, actions with their dates, check-ins and both
 * sign-offs. Built from the same plan the page shows; no pay in it.
 */
export function planDoc(o: DevApi, plan: Plan): PdfDoc {
  const { say } = o;
  const signers: PdfSigner[] = [];
  if (plan.manager !== null) {
    signers.push({ name: o.name(plan.manager.by),
      role: say("signManager"), signedOn: o.day(plan.manager.on) });
  }
  if (plan.employee !== null) {
    signers.push({ name: o.name(plan.employee.by),
      role: say("signEmployee"), signedOn: o.day(plan.employee.on) });
  }
  const missing = plan.manager === null ? say("signManager")
    : say("signEmployee");
  const sections: PdfSection[] = [
    plan.goals.length === 0
      ? { heading: say("goals"), paragraphs: [say("noGoals")] }
      : { heading: say("goals"), table: {
        columns: [say("goalTitle"), say("measure"), say("target"),
          say("status")],
        rows: plan.goals.map((g) => [g.title, g.measure, o.day(g.target),
          say(key("g", g.status) as "g_done")]) } },
    { heading: say("skills"), table: {
      columns: [say("skill"), say("targetLevel")],
      rows: plan.skills.map((k) => [o.skillName(k.skillId),
        say("level", { n: k.level })]) } },
    { heading: say("actions"), table: {
      columns: [say("actType"), say("actTitle"), say("provider"),
        say("start"), say("due"), say("status")],
      rows: plan.actions.map((a) => [say(key("t", a.type) as "t_course"),
        a.title, a.provider, o.day(a.start), o.day(a.due),
        say(key("a", a.status) as "a_done")]) } },
    { heading: say("checkins"), table: {
      columns: [say("checkDate"), say("checkBy"), say("checkStatus"),
        say("forGoal"), say("note")],
      rows: [...plan.checks].reverse().map((c) => [o.day(c.on),
        o.name(c.by), say(key("c", c.status) as "c_done"),
        c.goalId === null ? say("anyGoal")
          : plan.goals.find((g) => g.id === c.goalId)?.title ?? "",
        c.note]) } },
    { heading: say("agreement"), paragraphs: [plan.manager !== null &&
      plan.employee !== null ? say("pdfSigned")
      : say("pdfNotSigned", { who: missing })] },
  ];
  return {
    kind: "report", title: say("pdfTitle"),
    subtitle: `${o.name(plan.personId)}, ${o.roleOf(plan.personId)}`,
    lang: o.lang,
    meta: [[say("status"), o.stageWord(stageOf(plan))]],
    sections, signers,
  };
}
