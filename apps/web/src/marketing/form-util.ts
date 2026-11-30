import { count, text, type Explanation } from "../components/explain";
import type { MktForm, MktSubmission } from "./model";
import { slug } from "./util";
import type { Mkt } from "./useMarketing";

/** The name of a campaign, or "" when none. */
export const campaignName = (m: Mkt, id: string): string => {
  const c = m.w.campaigns.find((x) => x.id === id);
  return c === undefined ? "" : m.name(c);
};

export const eventName = (m: Mkt, id: string): string => {
  const e = m.w.events.find((x) => x.id === id);
  return e === undefined ? "" : m.title(e);
};

export const capturesOf = (m: Mkt, formId: string): MktSubmission[] =>
  m.w.submissions.filter((x) => x.formId === formId);

/** Why a capture belongs to the campaign it does (calc.attribute). */
export function attributionExplain(m: Mkt, sub: MktSubmission,
  form: MktForm): Explanation {
  const { say } = m;
  const utm = slug(sub.utmCampaign);
  const hit = utm === "" ? undefined : m.w.campaigns.find((c) =>
    c.utmCampaign === utm);
  const none = say("core.none");
  const formCamp = campaignName(m, form.campaignId);
  const result = campaignName(m, sub.campaignId);
  const steps = [{ text: say("frm.ex.stepUtm", { v: utm === "" ? "-"
    : utm }), value: text(hit === undefined ? none : m.name(hit)) }];
  if (hit === undefined) {
    steps.push({ text: say("frm.ex.stepForm"),
      value: text(formCamp === "" ? none : formCamp) });
  }
  steps.push({ text: result === "" ? say("frm.ex.stepNone")
    : say("frm.ex.stepResult", { name: result }),
  value: text(result === "" ? none : result) });
  return {
    id: `frm:attr:${sub.id}`, title: say("frm.ex.title"),
    subject: sub.name, summary: say("frm.ex.summary"),
    result: { label: say("frm.ex.result"),
      value: text(result === "" ? none : result) },
    inputs: [
      { label: say("frm.ex.utm"), value: text(utm === "" ? none : utm),
        from: say("frm.ex.utmFrom") },
      { label: say("frm.ex.formCamp"),
        value: text(formCamp === "" ? none : formCamp),
        from: say("frm.ex.formFrom") }],
    rules: [{ text: say("frm.ex.rule"), status: "convention",
      statusLabel: null, citation: say("frm.ex.cite") }],
    steps, notComputed: [say("frm.ex.left")], scope: say("frm.ex.scope"),
  };
}

/** Why a form's capture count is what it is. */
export function capturesExplain(m: Mkt, form: MktForm): Explanation {
  const { say } = m;
  const n = capturesOf(m, form.id).length;
  const words = say("frm.cap.count", { n });
  return {
    id: `frm:caps:${form.id}`, title: say("frm.cex.title"),
    subject: m.name(form), summary: say("frm.cex.summary"),
    result: { label: say("frm.cex.result"), value: count(n, words) },
    inputs: [{ label: say("frm.cex.step", { name: m.name(form) }),
      value: count(n, words), from: say("frm.cex.from") }],
    rules: [{ text: say("frm.cex.rule"), status: "convention",
      statusLabel: null, citation: say("frm.ex.cite") }],
    steps: [{ text: say("frm.cex.step", { name: m.name(form) }),
      value: count(n, words) },
    { text: say("frm.cex.total"), value: count(n, words) }],
    notComputed: [say("frm.cex.left")], scope: say("frm.ex.scope"),
  };
}
