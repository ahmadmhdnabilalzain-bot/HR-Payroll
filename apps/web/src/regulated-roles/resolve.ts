import { hrefOf } from "../demo/route";
import type { Fact, Resolver } from "../item/types";
import { holderName, roleIds, roleRow, STATE_WORD, stateNote }
  from "./source";

/**
 * The item page of one listed role (`#/item/regulated-role/<id>`): the
 * fact of its record, who holds the role and whether the General
 * manager has signed the record off as complete as entered. HR and the
 * General manager open any; the holder opens their own (`involves`).
 * No manager reaches it through the team (`personId` stays null), and
 * the IT manager never does. The fix is the panel (RoleFix).
 */
export const regulatedRole: Resolver = (c, id) => {
  const r = roleRow(c.d.payCalendar().asOf, roleIds(c.s), id);
  if (r === null) return null;
  const signed = c.s.regRoleSignoffs[id];
  const facts: Fact[] = [
    ...(r.record === null ? [] : [{ label: "Record entered",
      value: r.record.reference, iso: r.record.recordedOn }]),
    ...(r.record?.expiresOn == null ? [] : [{ label: "Record ends",
      value: r.label, iso: r.record.expiresOn }]),
  ];
  const who = holderName(c.d, r);
  return { type: "regulated-role", id, label: "Role record",
    title: `${r.label}, ${who}`,
    what: `${r.label} is a role the company lists. ${STATE_WORD[r.state]}` +
      `: ${stateNote(r).toLowerCase()}. ${signed === undefined
        ? "It has not been signed off." : "It was signed off as complete " +
          "as entered."}`,
    why: "The company lists the roles it keeps a record for and enters " +
      "each record's reference and dates. This page holds the fact that " +
      "a record exists, not its contents, and shows no result of any " +
      "check.",
    since: r.record === null ? null : { iso: r.record.recordedOn,
      word: "Recorded on" },
    state: r.state === "on-file" && signed !== undefined ? "done" : "open",
    stateWord: signed !== undefined ? "Signed off as complete as entered"
      : STATE_WORD[r.state],
    personId: null, involves: r.holderId === null ? [] : [r.holderId],
    ownerKey: null, ownerId: null,
    how: ["HR enters the record's reference and dates for the role.",
      "The General manager signs it off as complete as entered.",
      "Before the end date, HR enters the renewed record."],
    fix: { kind: "regrole", id }, fixTitle: "What you can do",
    record: { href: hrefOf("regulated-roles", "register"),
      label: "Open the register" },
    pay: false, facts };
};
