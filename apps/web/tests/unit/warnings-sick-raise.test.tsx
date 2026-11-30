import { cleanup, fireEvent, render, screen }
  from "@testing-library/react";
import { useEffect, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, useDemo, type Action } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { SickRaise } from "../../src/warnings/SickRaise";
import { As, source } from "../helpers/show";

afterEach(cleanup);

const rec = (from: string, to: string, days: number, by: string) => ({
  type: "absence-record", draft: { employeeId: "emp-017", kind: "sick",
    startDate: from, endDate: to, days, reason: "ill", origin: "hr",
    noShowKey: null, proofNeeded: false, recordedBy: by, role: "hr",
    recordedOn: source.at({}).people.asOf } }) as unknown as Action;

/** Sick cases only: the demo's seeded history holds two others. */
const sickCases = (s: { warnCases: { sick?: unknown }[] }): number =>
  s.warnCases.filter((c) => c.sick !== undefined).length;

/** Two sick records that share 7 Oct; a case is open on the first. */
function Seed(p: { children: React.ReactNode }) {
  const { state, dispatch } = useDemo();
  const n = sickCases(state);
  const [done, setDone] = useState(false);
  useEffect(() => {
    dispatch(rec("2026-10-05", "2026-10-07", 3, "hr"));
    dispatch(rec("2026-10-07", "2026-10-08", 2, "hr"));
    setDone(true);
  }, [dispatch]);
  useEffect(() => {
    if (!done || state.absences.length < 2 || n > 0) {
      return;
    }
    const first = state.absences.find((r) => r.startDate === "2026-10-05")!;
    dispatch({ type: "warn-sick-open", draft: { employeeId: "emp-017",
      ground: "alcohol-drugs", source: `rec:${first.id}`,
      days: ["2026-10-05", "2026-10-06", "2026-10-07"],
      authorityReport: true, medicalReport: false,
      bookedOn: "2026-10-01", bookedBy: "hr" } } as unknown as Action);
  }, [done, state.absences, n, dispatch]);
  return n > 0 ? <>{p.children}</> : null;
}

function Second() {
  const { state } = useDemo();
  const other = state.absences.find((r) => r.startDate === "2026-10-07")!;
  return (<>
    <SickRaise source={`rec:${other.id}`} />
    <p data-testid="n">{sickCases(state)}</p>
  </>);
}

describe("raising a case on days another case holds", () => {
  it("says so, opens nothing, no toast, no navigation", async () => {
    location.hash = "#/warnings/sick";
    render(
      <LocaleProvider><DemoProvider source={source}><ToastProvider>
        <As role="hr"><Seed><Second /></Seed></As>
      </ToastProvider></DemoProvider></LocaleProvider>);
    fireEvent.click(await screen.findByRole("button",
      { name: "Open the case" }));
    expect((await screen.findByTestId("sick-overlap")).textContent)
      .toMatch(/already open/);
    expect(screen.getByTestId("n").textContent).toBe("1");
    expect(screen.queryByText(/Case opened/)).toBeNull();
    expect(location.hash).toBe("#/warnings/sick");
  });
});
