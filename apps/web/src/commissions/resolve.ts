import { hrefOf } from "../demo/route";
import type { Fact, ItemModel, Resolver } from "../item/types";
import { AGENT_MONTH, AGENT_MONTH_TEXT, KIND_WORD, statementOf,
  windowDays } from "./source";
import { agentStatus } from "./state";
import { sayIn } from "./words";

/**
 * The item page of one payee's statement (`#/item/agent-statement/<id>`).
 * A pure model like the others in src/item/: what it is, why it
 * matters, who owns it and what to do. The fix is the statement panel
 * (StatementFix). It is pay, so the IT manager never opens it, and a
 * payee is not an employee, so no manager or employee does either.
 */
export const agentStatement: Resolver = (c, id) => {
  const st = statementOf(windowDays(c.s), id);
  if (st === null) return null;
  const month = c.s.agentMonths[AGENT_MONTH];
  const status = agentStatus(month);
  const done = status === "signed" || status === "booked";
  const facts: Fact[] = [
    { label: "Statement month", value: AGENT_MONTH_TEXT,
      iso: `${AGENT_MONTH}-01` },
    ...st.clawbacks.map((x): Fact => ({ label: "Policy cancelled",
      value: `${x.ref}, ${x.inWindow ? "inside" : "outside"} the window`,
      iso: x.cancelledOn })),
  ];
  const owed = st.payable > 0n ? "Something is recorded as owed; the " +
    "amounts are in the lines below." : "Nothing is recorded as owed " +
    "this month.";
  const carried = st.carriedOut > 0n ? " A balance is carried to the " +
    "next statement." : "";
  return { type: "agent-statement", id, label: "Commission statement",
    title: `${KIND_WORD[st.payee.kind]} ${st.payee.name}, ` +
      AGENT_MONTH_TEXT,
    what: `${st.payee.name}'s commission for ${AGENT_MONTH_TEXT} under the ` +
      `plan on file. ${owed}${carried}`,
    why: "A statement is the company's record of what it owes a payee " +
      "under the written plan. A cancelled policy gives its commission " +
      "back against later commission, never against a salary. Nothing is " +
      "paid from this page. " + sayIn(c.lang ?? "en")("not.line"),
    since: { iso: `${AGENT_MONTH}-01`, word: "For the month of" },
    state: done ? "done" : "open",
    stateWord: ({ open: "Not prepared", waiting: "Waiting for sign-off",
      signed: "Signed off", declined: "Declined",
      booked: "Booked for payment" })[status],
    personId: null, involves: [], ownerKey: null, ownerId: null,
    how: ["HR prepares the month's statements, all at once.",
      "The General manager signs them off or declines them.",
      "HR books the signed statements for payment outside this product."],
    fix: { kind: "commissions", id }, fixTitle: "What you can do",
    record: { href: hrefOf("commissions", "statements"),
      label: "Open the statements" },
    pay: true, facts };
};
