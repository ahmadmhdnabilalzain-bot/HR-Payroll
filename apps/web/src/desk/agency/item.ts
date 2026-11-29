import { buildReferralSource } from "../../demo/data/referrals";
import { hrefOf } from "../../demo/route";
import { demoCompany } from "../../tenant/company";
import { formatDate } from "../../i18n/format";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, type Viewer } from "../ctx";
import { mayOpen, OUTCOME_WORD, placementsOf, STATE_WORD } from "./model";

/**
 * A placement and its guarantee as an item page
 * (`#/item/desk/agency.<key>`). HR and the General manager only; a pay
 * item, so the IT manager never sees it.
 */
export function agencyItem(c: Ctx, key: string, v: Viewer)
  : ItemModel | null {
  if (!mayOpen(v)) return null;
  const dc = ctxOf(c.d, c.s, c.time);
  const co = demoCompany();
  const p = placementsOf(dc, c.s, buildReferralSource().rows, (id) =>
    co.employees.find((e) => e.id === id)?.basicMonthly ?? null)
    .find((x) => x.key === key);
  if (p === undefined) return null;
  const day = (iso: string): string => formatDate(iso, "en");
  const open = p.state === "left-inside" && p.outcome === null;
  return { type: "desk", id: `agency.${key}`, label: "Agency placement",
    title: `${p.name}, from ${p.agency}`,
    what: `${STATE_WORD[p.state]}. Started ${day(p.startOn)}; the ` +
      `guarantee in ${p.agreementRef} runs ${String(p.guaranteeDays)} ` +
      `days, to ${day(p.guaranteeEnds)}.`,
    why: "An agency's fee is owed for a hire who stays. If the person " +
      "leaves inside the guarantee, the agreement says what the agency " +
      "owes back; the fee waits until that is settled.",
    since: { iso: p.startOn, word: "Started" },
    state: open ? "open" : "done",
    stateWord: p.outcome !== null ? OUTCOME_WORD[p.outcome]
      : open ? (p.held ? "Fee held, follow-up needed" : "Needs a decision")
        : STATE_WORD[p.state],
    personId: p.employeeId, involves: [], ownerKey: null, ownerId: null,
    how: open ? ["Hold the fee, as a proposal for finance.",
      "Book the follow-up task for a credit note or a replacement.",
      "Record the outcome when the agency answers."] : [],
    fix: { kind: "steps" }, fixTitle: "What to do",
    record: { href: hrefOf("desk", "agency", p.key),
      label: "Open the placement" },
    pay: true, facts: [] };
}
