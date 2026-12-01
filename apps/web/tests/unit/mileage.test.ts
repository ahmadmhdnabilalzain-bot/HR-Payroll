import { cleanup, configure, fireEvent, screen, waitFor }
  from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DEMO_PLACES } from "@payroll/engine";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action }
  from "../../src/demo/state";
import { mileageExplanation, PLACES, quoteMileage }
  from "../../src/mileage/model";
import { mileageOf } from "../../src/mileage/state";
import { contractProblems } from "../../src/components/explain/types";
import { createT } from "../../src/i18n/t";
import { show } from "../helpers/mileage-render";
import { useFreshStory } from "../helpers/story";

configure({ asyncUtilTimeout: 8000 });
const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};
useFreshStory();
afterEach(cleanup);
const TODAY = buildDemoSource().at({}).people.asOf;
const ON: Action = { type: "mileage-save", by: "x", on: TODAY,
  enabled: true, perKmFils: 50 };
const OFF: Action = { type: "mileage-save", by: "x", on: TODAY,
  enabled: false, perKmFils: 50 };

const pick = (label: string, id: string): void => {
  fireEvent.change(screen.getByLabelText(label), { target: { value: id } });
};
const A = DEMO_PLACES[0]!.id;
const B = DEMO_PLACES[3]!.id;

describe("the mileage switch", () => {
  it("is off by default, with a rate of 0 and no version", () => {
    expect(mileageOf(INITIAL)).toEqual({ enabled: false, perKmFils: 0,
      version: 0 });
  });
  it("hides the mileage branch while off", async () => {
    show([OFF]);
    await waitFor(() => expect(screen.getByText("New claim")).toBeTruthy());
    expect(screen.queryByRole("button", { name: "Mileage claim" }))
      .toBeNull();
  });
  it("each save is a version and writes an audit line", () => {
    const s = reduce(reduce(INITIAL, ON), OFF);
    expect(s.mileageSettings.map((v) => v.version)).toEqual([1, 2]);
    expect(mileageOf(s).enabled).toBe(false);
    const line = auditFor(ON, reduce(INITIAL, ON),
      buildDemoSource().at({}));
    expect(JSON.stringify(line)).toContain("mileage");
  });
});

describe("the figure", () => {
  const q = (entered: string, reason: string) => quoteMileage(
    reduce(INITIAL, ON), { from: A, to: B, entered, reason });
  it("uses the connector's places and the rate in fils", () => {
    expect(PLACES).toEqual(DEMO_PLACES);
    const r = q("", "");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.q.total).toBe(BigInt(r.q.computedKm) * 50n);
    const e = mileageExplanation(r.q, createT("en"));
    expect(contractProblems(e)).toEqual([]);
  });
  it("refuses an adjustment without a reason", () => {
    expect(q("40", "")).toEqual({ ok: false, error: "reason" });
    expect(q("40", "  ")).toEqual({ ok: false, error: "reason" });
    const r = q("40", "Detour to the client");
    expect(r.ok && r.q.adjust.flag).toBe("distance-adjusted");
  });
  it("does not flag an entry equal to the computed distance", () => {
    const base = q("", "");
    if (!base.ok) throw new Error("no quote");
    const same = q(String(base.q.computedKm), "");
    expect(same.ok && same.q.adjust.flag).toBe("none");
  });
});

describe("the claim form", () => {
  it("shows the mileage claim, with why this figure, while on", async () => {
    show([ON]);
    fireEvent.click(await screen.findByRole("button",
      { name: "Mileage claim" }));
    pick("From place", A);
    pick("To place", B);
    expect((screen.getByLabelText("Distance (km)") as HTMLInputElement)
      .value).not.toBe("");
    expect(screen.getByRole("button", { name: "Why this figure" }))
      .toBeTruthy();
  });
  it("needs a reason to change the distance, then flags the item",
    async () => {
      show([ON]);
      fireEvent.click(await screen.findByRole("button",
        { name: "Mileage claim" }));
      pick("From place", A);
      pick("To place", B);
      fireEvent.change(screen.getByLabelText("Adjust distance (km)"),
        { target: { value: "999" } });
      fireEvent.click(screen.getByRole("button",
        { name: "Send for sign off" }));
      expect((await screen.findByRole("alert")).textContent).toContain(
        "Give a reason");
      expect(screen.getByTestId("lines").textContent).toBe("[]");
      fireEvent.change(screen.getByLabelText("Reason for the change"),
        { target: { value: "Road closed" } });
      fireEvent.click(screen.getByRole("button",
        { name: "Send for sign off" }));
      await waitFor(() => expect(screen.getByTestId("lines").textContent)
        .toBe('[["distance-adjusted",999,"Road closed"]]'));
      await waitFor(() => expect(document.body.textContent).toContain(
        "Distance changed by claimant"));
    });
});
