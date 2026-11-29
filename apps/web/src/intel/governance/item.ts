import { FRAUD_OUTCOMES, FRAUD_TIER_WORD, STEP_KIND_WORD, outsideApp }
  from "../../demo/data/governance";
import type { Resolver } from "../../item/types";
import { canOpen, viewerOf } from "./access";
import { govHref } from "./bits";
import { parseGovRef } from "./ids";
import { findingRows, namedIn, stepRequests } from "./model";

/**
 * A payroll check or a step-up request as an item page
 * (`#/item/gov/f.<id>` and `#/item/gov/s.<id>`). The seat rule is applied
 * HERE and not left to the page's `mayView` (which lets a subject open an
 * item about themselves): the wrong seat, a person the check names, and
 * a module that is off all read as "missing", the same as a record that
 * does not exist, so a typed link tells a stranger nothing.
 */
export const govItem: Resolver = (c, id) => {
  const ref = parseGovRef(id);
  if (ref === null) return null;
  const v = viewerOf(c.d, c.s);
  const name = (x: string): string => c.d.employee(x).name.en;
  if (ref.kind === "f") {
    if (!canOpen(v, "fraud")) return null;
    const row = findingRows(c.d, c.s).find((r) => r.f.id === ref.id);
    if (row === undefined || namedIn(row.f, v.me)) return null;
    const { f, done } = row;
    const out = done === null ? null : FRAUD_OUTCOMES.find((o) =>
      o.id === done.outcome)?.label ?? done.outcome;
    return { type: "gov", id, label: "Payroll check", title: f.title,
      what: `${f.people.map(name).join(" and ")}. ${f.basis.join(" ")}`,
      why: `${FRAUD_TIER_WORD[f.tier]}. This needs a person's look; there ` +
        "are often ordinary reasons. Nothing here changes pay, and nobody " +
        "is accused of anything.",
      since: { iso: c.d.people.asOf, word: "Raised" },
      state: done === null ? "open" : "done",
      stateWord: done === null ? "Needs checking" : "Settled",
      personId: null, involves: [], ownerKey: "gov-payroll-check",
      ownerId: null,
      how: ["Look at the basis above and the records it names.",
        "Settle it with the reason that fits, and a line on what you " +
          "found.", "Passing it up to the General manager is a reason too."],
      fix: { kind: "intel", ref: id },
      record: { href: govHref("fraud"), label: "Open the payroll checks" },
      pay: false, facts: done === null ? [] : [{ label: "Settled",
        value: `${out ?? ""}${done.note === "" ? "" : `. ${done.note}`}`,
        iso: done.on }] };
  }
  if (!canOpen(v, "stepup")) return null;
  const r = stepRequests(c.d, c.s).find((x) => x.id === ref.id);
  if (r === undefined) return null;
  const who = name(r.draft.personId);
  const detail = r.draft.kind === "iban-change"
    ? `a new salary account ending ${r.draft.newIban.slice(-4)}`
    : `a payment of AED ${r.draft.amount.toLocaleString("en-US")}.00`;
  const word = { waiting: "Waiting for sign-off", confirm:
    "Waiting for the second device", done: "Confirmed",
  declined: "Declined" }[r.stage];
  return { type: "gov", id, label: "Step-up request",
    title: `${STEP_KIND_WORD[r.draft.kind]} for ${who}`,
    what: `${name(r.makerId)} asked for ${detail}. Reason: ${
      r.draft.reason}`,
    why: outsideApp(r.draft.channel) ? "The instruction came from " +
      "outside the app. A voice, video or message request is not an " +
      "sign-off: the person named must sign it off here." : "Money that " +
      "moves to a new place or outside the run needs a second person and " +
      "a second device.",
    since: { iso: r.raisedOn, word: "Asked" },
    state: r.stage === "done" || r.stage === "declined" ? "done" : "open",
    stateWord: word, personId: null, involves: [r.makerId],
    ownerKey: "gov-step-up", ownerId: r.checkerId,
    how: ["The checker signs off or declines.",
      "After a sign-off, the confirmation on the checker's own device.",
      "An account change then waits out its cooling-off."],
    fix: { kind: "intel", ref: id },
    record: { href: govHref("step-up"), label: "Open step-up approvals" },
    pay: true, facts: [] };
};
