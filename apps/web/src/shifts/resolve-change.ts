import type { Ctx, ItemModel } from "../item/types";
import { createT } from "../i18n/t";
import { shiftLabel } from "./change";
import type { ChangeView } from "./model";
import { shiftsHref } from "./route";

/**
 * The item page of a shift change request. It takes the swap's item
 * kind (same page, same fix panel), so the registry gains no new kind.
 * The words are the English ones; the page's own labels follow the
 * language of the shell.
 */
export function shiftChangeItem(c: Ctx, ch: ChangeView): ItemModel {
  const { d } = c;
  const t = createT("en");
  const p = d.shifts.people.find((x) => x.id === ch.employeeId)!;
  const br = d.shifts.branch(p.branchId);
  const done = ch.decided !== null;
  const day = d.shifts.lib.dayWord(ch.date);
  return { type: "shift-swap", id: ch.id, label: t("rot.chgOne"),
    title: `${p.name}, ${day}`,
    what: t("rot.itemWhat", { name: p.name, from: shiftLabel(d,
      ch.fromShiftId), to: shiftLabel(d, ch.toShiftId), day }) +
      ` ${ch.reason}`,
    why: t("rot.itemWhy"), since: { iso: ch.on, word: t("rot.askedOn") },
    state: done ? "done" : "open", stateWord: !done ? t("rot.waiting")
      : ch.decided!.verdict === "sign-off" ? t("rot.signedOff")
        : t("rot.declined"),
    personId: p.id, involves: [p.id, ch.by, br.managerId],
    ownerKey: null, ownerId: br.managerId,
    how: [t("rot.itemHow1"), t("rot.itemHow2")],
    fix: { kind: "shift", item: "shift-swap", id: ch.id },
    record: { href: shiftsHref("open", p.branchId),
      label: t("rot.itemRecord") }, pay: false,
    facts: [{ label: t("rot.askedFact"), value: ch.reason, iso: ch.on }] };
}
