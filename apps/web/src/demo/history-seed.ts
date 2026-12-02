import {
  firstChoices,
  isLetter,
  stepsFor,
  templatesOf,
} from "../asks/model";
import { nextDevice } from "../it/model";
import { enabled } from "../tenant/modules";
import type { DemoData } from "./data/types";
import type { Action, DemoState, Role } from "./state";

/**
 * The demo starts with some history (LEDGER 24v): requests that were
 * sent and finished before the demo's today, so the request lists, the
 * IT queue, the equipment pages and the people's own pages show
 * something real. Each is made with the app's own actions (the same ones
 * a click sends), so the lists, counts and chains cannot disagree with
 * what a person would make. Every one is finished (signed off, or
 * declined), so no queue, no "Waiting for a decision" count and no pay
 * figure moves. Not routed through the audit trail: the trail starts at
 * the demo's first click, as before.
 */

type Reduce = (s: DemoState, a: Action) => DemoState;

/** The sign-off role of a chain step, as the signer's own role. */
const roleOf = (r: string): Role => r === "gm" || r === "deputy" ? "gm"
  : r === "line-manager" ? "manager" : r === "it" || r === "it-officer"
    ? "it" : "hr";

interface Seed {
  /** The person asking; their role in the demo's role switch. */
  who: string;
  role: Role;
  template: string;
  /** Drop-down picks that differ from the first choice. */
  pick?: Record<string, string>;
  sent: string;
  /** Days after sending that each step signed. */
  signedAfter: number;
  /** Declined at the first step instead of signed. */
  declined?: string;
  /** For hardware: the model that was handed over. */
  gave?: boolean;
  /** Left open at IT's step (the last sign-off is not given), with the
   * state IT put it in. */
  atIt?: { status: "ready-to-order" | "ordered"; expected: string | null };
}

const day = (iso: string, plus: number): string => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + plus);
  return d.toISOString().slice(0, 10);
};

const SEEDS: readonly Seed[] = [
  { who: "emp-017", role: "employee", template: "tpl-experience",
    sent: "2026-09-08", signedAfter: 2 },
  { who: "emp-017", role: "employee", template: "tpl-it-equipment",
    pick: { kind: "Monitor", model: "Vista 24-inch monitor" },
    sent: "2026-09-15", signedAfter: 2, gave: true },
  { who: "emp-016", role: "manager", template: "tpl-employment-proof",
    sent: "2026-09-10", signedAfter: 1 },
  { who: "emp-016", role: "manager", template: "tpl-it-fault",
    sent: "2026-10-06", signedAfter: 1 },
  { who: "emp-028", role: "hr", template: "tpl-employment-proof",
    sent: "2026-09-02", signedAfter: 2 },
  { who: "emp-001", role: "gm", template: "tpl-address-proof",
    sent: "2026-08-25", signedAfter: 1 },
  { who: "emp-030", role: "it", template: "tpl-it-equipment",
    pick: { kind: "Monitor", model: "Vista 27-inch monitor" },
    sent: "2026-09-21", signedAfter: 2, gave: true },
  { who: "emp-026", role: "employee", template: "tpl-experience",
    sent: "2026-09-17", signedAfter: 2 },
  { who: "emp-026", role: "employee", template: "tpl-it-access",
    sent: "2026-10-01", signedAfter: 1 },
  { who: "emp-027", role: "employee", template: "tpl-address-proof",
    sent: "2026-09-24", signedAfter: 2 },
  { who: "emp-020", role: "employee", template: "tpl-address-proof",
    sent: "2026-10-05", signedAfter: 2 },
  { who: "emp-002", role: "employee", template: "tpl-visa-letter",
    sent: "2026-09-03", signedAfter: 2 },
  { who: "emp-024", role: "employee", template: "tpl-it-other",
    sent: "2026-10-08", signedAfter: 1 },
  { who: "emp-031", role: "employee", template: "tpl-employment-proof",
    sent: "2026-09-29", signedAfter: 1 },
  { who: "emp-029", role: "employee", template: "tpl-experience",
    sent: "2026-09-11", signedAfter: 2 },
  { who: "emp-003", role: "employee", template: "tpl-experience",
    sent: "2026-09-14", signedAfter: 2 },
  { who: "emp-004", role: "employee", template: "tpl-it-equipment",
    pick: { kind: "Monitor", model: "Vista 24-inch monitor" },
    sent: "2026-09-28", signedAfter: 1, declined: "Not in this " +
    "quarter's budget. Please ask again in January." },
  { who: "emp-018", role: "employee", template: "tpl-it-equipment",
    pick: { kind: "Headset", model: "Aria USB headset" },
    sent: "2026-10-22", signedAfter: 1,
    atIt: { status: "ready-to-order", expected: null } },
  { who: "emp-023", role: "employee", template: "tpl-it-software",
    pick: { model: "PDF editor licence" }, sent: "2026-10-19",
    signedAfter: 1, atIt: { status: "ordered", expected: "2026-11-04" } },
  { who: "emp-025", role: "employee", template: "tpl-employment-proof",
    sent: "2026-10-12", signedAfter: 1 },
];

/** Apply the history to a fresh state. A seed whose person, template or
 * chain is not in this company's data is skipped. */
export function seedHistory(s0: DemoState, d: DemoData, reduce: Reduce)
  : DemoState {
  // The insurer and the contractor have other people under these ids.
  if (!d.people.bankRoster) return s0;
  let s = s0;
  for (const x of SEEDS) {
    const person = d.people.person(x.who);
    const tpl = templatesOf(d, s).find((t) => t.id === x.template);
    if (person === null || tpl === undefined) continue;
    // A tenant without the module has no such history.
    if (!enabled(tpl.group === "it" ? "it" : "asks")) continue;
    const choices = { ...firstChoices(d, tpl), ...x.pick };
    const priced = tpl.signing === "it-equipment" ||
      tpl.signing === "it-software";
    const chain = d.signing.chain(tpl.signing, x.who, stepsFor(d, s,
      tpl.signing), priced ? d.it.costOf(choices) : 0n);
    if (chain.steps.length === 0) continue;
    const id = `ask-${String(s.nextAsk)}`;
    s = reduce(s, { type: "ask-new", draft: { templateId: tpl.id,
      name: tpl.name, body: tpl.body, letterhead: tpl.letterhead,
      showsPay: tpl.showsPay, type: tpl.signing, employeeId: x.who,
      choices, addressee: tpl.group === "it" ? "IT"
        : d.signing.addressee(choices), chain: chain.steps,
      workingDays: tpl.turnaroundDays ?? chain.workingDays, sentOn: x.sent,
      by: x.who, role: x.role } });
    let when = x.sent;
    const last = chain.steps.length - 1;
    let stopped = false;
    for (const [at, step] of chain.steps.entries()) {
      if (x.atIt !== undefined && at === last) break;
      when = day(when, x.signedAfter);
      const stop = x.declined !== undefined && step.order === 1;
      const signer = d.people.person(step.personId);
      s = reduce(s, { type: "ask-mark", mark: { askId: id,
        order: step.order, verdict: stop ? "declined" : "signed",
        by: step.personId, name: step.name, title: signer?.role.en ??
          step.title, role: roleOf(step.role), on: when,
        comment: stop ? x.declined ?? null : null } });
      if (stop) { stopped = true; break; }
    }
    // A finished letter was issued to the employee on its last signature
    // day (HR issues it; the history shows it as issued, as before).
    if (!stopped && x.atIt === undefined && isLetter(tpl.signing)) {
      const hr = d.people.personas().hrId;
      s = reduce(s, { type: "ask-mark", mark: { askId: id, order: 0,
        verdict: "issued", by: hr, name: d.people.person(hr)?.name.en ?? hr,
        title: d.people.person(hr)?.role.en ?? "", role: "hr", on: when,
        comment: null } });
    }
    if (x.atIt !== undefined) {
      s = reduce(s, { type: "it-log", event: { kind: "status", askId: id,
        by: d.people.personas().itId, on: when, status: x.atIt.status,
        expected: x.atIt.expected, reason: null } });
    }
    const model = d.it.modelNamed(choices["model"] ?? "");
    if (x.gave === true && model !== undefined) {
      const dev = nextDevice(d, s, model.id);
      s = reduce(s, { type: "it-log", event: { kind: "device", askId: id,
        by: d.people.personas().itId, on: when, tag: dev.tag,
        serial: dev.serial, modelId: model.id, auto: false } });
    }
  }
  return s;
}
