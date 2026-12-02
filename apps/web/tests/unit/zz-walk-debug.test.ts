import { it } from "vitest";
import { INITIAL, reduce, type Action } from "../../src/demo/state";
import { residencyPending, contractSent, PROBE_DAY } from "./decline-probe-setup";
it("debug", () => {
  const s0 = { ...INITIAL, role: "hr" as const };
  const a = reduce(s0, { type: "res-set", value: "uae-hosting", note: "", by: "e", on: "2026-11-30T09:30:00" } as Action);
  console.log("set", a.residency.everSet, a.residency.value, a.residency.history.length);
  const b = reduce(a, { type: "res-propose", value: "client-server", note: "", by: "e", on: "2026-11-30T09:30:00" } as Action);
  console.log("propose", b.residency.pending, b.role);
  const c = residencyPending();
  console.log("pending", c.residency.pending, c.residency.everSet);
  const k = contractSent();
  console.log("contract", JSON.stringify(k.contracts.contracts.find((x) => x.id === "con-11")?.stored), k.contracts.contracts.find((x) => x.id === "con-11")?.steps);
  console.log("cons", k.contracts.contracts.length, PROBE_DAY);
});
