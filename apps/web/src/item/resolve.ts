import { fine, reminder, vehicle } from "../fleet/resolve";
import { govItem } from "../intel/governance/item";
import { okrItem } from "../okr/item";
import { mayView } from "./access";
import type { ItemKind } from "./href";
import { anomaly, approvalKind, decision, payIssue } from "./resolve-pay";
import { expiry, govLetter, hiringRequest, letter, request }
  from "./resolve-people";
import { recCandidate, recInterview, recOffer, recReminder,
  recRequisition } from "./resolve-recruiting";
import { notification, task } from "./resolve-work";
import { clockAlert } from "../clock/item";
import type { Ctx, ItemModel, Resolver } from "./types";
import { shiftClaim, shiftGap, shiftSwap, shiftWarning }
  from "../shifts/resolve";

const RESOLVERS: Record<ItemKind, Resolver> = {
  "pay-issue": payIssue, decision, expiry, request, letter, task,
  notification, "gov-letter": govLetter, anomaly,
  "hiring-request": hiringRequest, leave: approvalKind("leave", "leave"),
  "shift-gap": shiftGap, "shift-warning": shiftWarning,
  "shift-claim": shiftClaim, "shift-swap": shiftSwap,
  "clock-alert": clockAlert,
  expense: approvalKind("expense", "expense"),
  overtime: approvalKind("overtime", "overtime"),
  vehicle, fine, "fleet-reminder": reminder,
  "rec-requisition": recRequisition, "rec-candidate": recCandidate,
  "rec-interview": recInterview, "rec-offer": recOffer,
  "rec-reminder": recReminder,
  okr: okrItem,
  // Lazy: governance reads the approvals and OKR stores, which import back.
  gov: (c, id) => govItem(c, id),
  // A document is a paper with an end date: the same record.
  document: (c, id) => {
    const m = expiry(c, id);
    return m === null ? null : { ...m, type: "document" };
  },
};

export type Found =
  | { status: "ok"; model: ItemModel }
  | { status: "missing" }
  | { status: "denied" };

/**
 * The one way to read an item: its model, or why there is none. A
 * notification opens the item it is about; where the viewer may not
 * open that, it stays a plain notification.
 */
export function resolveItem(c: Ctx, type: ItemKind, id: string): Found {
  const m = RESOLVERS[type](c, id);
  if (m === null) return { status: "missing" };
  return mayView(c, m) ? { status: "ok", model: m }
    : { status: "denied" };
}
