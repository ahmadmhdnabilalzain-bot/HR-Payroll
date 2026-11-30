import type { TimeFlowCtx } from "./conformance-time";

/** One happy-path call per attendance device punch route. */
export async function deviceFlow(f: TimeFlowCtx): Promise<void> {
  const { hit, owner, c, empId } = f;
  // April: earlier flows sign off March for this employee, and a day under
  // a submitted or signed-off timesheet is refused (TIMESHEET_LOCKED).
  const at = (hh: string) => `2026-04-02T${hh}:00:00.000Z`;
  const imp = await hit("importDevicePunches", owner, c, {}, { punches: [
    { deviceCode: "NG-HQ-01", badge: "0017", at: at("04"),
      direction: "in" },
    { deviceCode: "NG-HQ-01", badge: "0099", at: at("05"),
      direction: null }] });
  const [a, b] = imp.body.items as { id: string }[];
  await hit("listDevicePunches", owner, c, {}, undefined,
    { query: "?status=awaiting-match" });
  await hit("matchDevicePunch", owner, c, { id: a!.id },
    { employeeId: empId });
  await hit("declineDevicePunch", owner, c, { id: b!.id },
    { reason: "Installer test" });
}
