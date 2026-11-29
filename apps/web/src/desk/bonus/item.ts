import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import type { Ctx, ItemModel } from "../../item/types";
import { ctxOf, type Viewer } from "../ctx";
import { basicOfCompany } from "./basic";
import { branchesOf, branchOf, mayOpen, RULE_WORD } from "./model";

/**
 * A bonus draft as an item page (`#/item/desk/bonus.<draft>`): the
 * rule, the people and the state in words, never an amount (the page
 * shows the amounts through the masked figure). HR and the General
 * manager only; a pay item, so the IT manager never sees it.
 */
export function bonusItem(c: Ctx, ref: string, v: Viewer)
  : ItemModel | null {
  if (!mayOpen(v)) return null;
  const dc = ctxOf(c.d, c.s, c.time);
  const b = branchOf(branchesOf(dc, c.s, basicOfCompany), ref);
  if (b === undefined) return null;
  const word = { draft: "A draft", sent: "Waiting for sign-off",
    signed: "Signed off", declined: "Declined" }[b.state];
  const d = (iso: string): string => formatDate(iso, "en");
  return { type: "desk", id: `bonus.${ref}`, label: "Bonus pool draft",
    title: `Bonus pool draft: ${b.name}`,
    what: `${RULE_WORD[b.rule]}, ${String(b.shares.length)} people` +
      `${b.probation ? "" : ", people on probation left out"}. Saved ` +
      `${d(b.madeOn)} by ${dc.name(b.makerId)}.` +
      (b.decidedOn === null || b.deciderId === null ? ""
        : ` ${word} on ${d(b.decidedOn)} by ${dc.name(b.deciderId)}.`),
    why: "A bonus split is tried as a draft first, so two ways of " +
      "sharing the pool can be held side by side. A draft pays nothing; " +
      "a signed-off one is what finance may load.",
    since: { iso: b.madeOn, word: "Saved" },
    state: b.state === "signed" || b.state === "declined" ? "done"
      : "open", stateWord: word, personId: null, involves: [],
    ownerKey: null, ownerId: null,
    how: b.state === "draft" ? ["Compare it with the other drafts.",
      "Send it for sign-off, as a task."] : b.state === "sent"
      ? ["The General manager signs it off or declines it."] : [],
    fix: { kind: "steps" }, fixTitle: "What to do",
    record: { href: hrefOf("desk", "bonus", ref),
      label: "Open the draft" }, pay: true, facts: [] };
}
