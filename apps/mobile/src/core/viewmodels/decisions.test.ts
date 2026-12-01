import { describe, expect, it } from "vitest";
import type { ExpiryView, WaitingView } from "../views";
import { decisionLabels, groupExpiries, sortWaiting } from "./decisions";

const w = (id: string, sla: WaitingView["sla"], dueOn: string)
  : WaitingView => ({ id, sla, dueOn, type: { en: "", ar: "" },
  title: { en: "", ar: "" }, webPath: "x" });
const e = (id: string, bucket: ExpiryView["bucket"], daysLeft: number)
  : ExpiryView => ({ id, bucket, daysLeft, who: { en: "", ar: "" },
  kind: { en: "", ar: "" }, expiresOn: "2026-12-01" });

describe("decisionLabels", () => {
  it("signs off for every kind of item, never approves", () => {
    const labels = decisionLabels();
    expect(labels.signOff).toBe("approvals.signOff");
    expect(labels.signingOff).toBe("approvals.signingOff");
    expect(labels.signedOff).toBe("approvals.signedOff");
  });
});

describe("sortWaiting", () => {
  it("orders by urgency then due date then id", () => {
    const out = sortWaiting([
      w("d", "on-time", "2026-12-01"), w("c", "overdue", "2026-11-20"),
      w("b", "due-today", "2026-11-30"), w("a", "overdue", "2026-11-10"),
    ]);
    expect(out.map((r) => r.id)).toEqual(["a", "c", "b", "d"]);
  });
  it("does not change its input", () => {
    const rows = [w("b", "on-time", "2"), w("a", "overdue", "1")];
    sortWaiting(rows);
    expect(rows[0]?.id).toBe("b");
  });
});

describe("groupExpiries", () => {
  it("groups in bucket order, sorted, dropping empty ones", () => {
    const g = groupExpiries([
      e("1", "60", 45), e("2", "expired", -2), e("3", "60", 35),
      e("4", "expired", -9),
    ]);
    expect(g.map((x) => x.bucket)).toEqual(["expired", "60"]);
    expect(g[0]?.rows.map((r) => r.id)).toEqual(["4", "2"]);
    expect(g[1]?.rows.map((r) => r.id)).toEqual(["3", "1"]);
  });
  it("is empty for no rows", () => {
    expect(groupExpiries([])).toEqual([]);
  });
});
