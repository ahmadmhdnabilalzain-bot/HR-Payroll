import { cleanup, configure, fireEvent, render, screen, waitFor }
  from "@testing-library/react";
import { Suspense, useEffect } from "react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadRunSource } from "../../src/demo/data/run-load";
import { loadExtras } from "../../src/demo/data/payroll-extras-load";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { loadAbsenceFx } from "../../src/absence/load";
import { loadPay } from "../../src/pay/load";
import { loadPayFx } from "../../src/payfx/load";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { savePrefs } from "../../src/lib/prefs";
import { ServerCheck } from "../../src/payrun/ServerCheck";
import { useFreshStory } from "../helpers/story";

/**
 * The pay run's "Computed from stored records" line: agrees with the
 * server's figures for the sample company, speaks Arabic, masks with
 * Hide amounts, and is absent for the IT manager (who sees no pay).
 */
useFreshStory();
configure({ asyncUtilTimeout: 20000 });
afterEach(() => { cleanup(); savePrefs({ lang: null, theme: null }); });
beforeAll(async () => {
  await Promise.all([loadPayFx(), loadRunSource(), loadExtras(),
    loadTimeSource(), loadAbsenceFx(), loadPay()]);
},
60000);
const source = buildDemoSource();

function Setup(p: { role?: "it"; hide?: boolean }) {
  const { dispatch } = useDemo();
  useEffect(() => {
    if (p.role !== undefined) dispatch({ type: "role", role: p.role });
    if (p.hide === true) dispatch({ type: "toggle-amounts" });
  }, [dispatch, p.role, p.hide]);
  return null;
}

const show = (o: { role?: "it"; hide?: boolean } = {}) => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <Setup {...o} />
      <Suspense fallback={null}><ServerCheck /></Suspense>
    </DemoProvider>
  </LocaleProvider>);

describe("ServerCheck", () => {
  it("says it matches, with the net, and opens its working", async () => {
    show();
    const box = await screen.findByTestId("server-check");
    expect(box.getAttribute("data-agrees")).toBe("yes");
    expect(box.textContent).toContain("Computed from stored records");
    expect(box.textContent).toContain("Matches the server figures: net");
    expect(box.textContent).toContain("933,730.94");
    expect(box.textContent).toContain("31 people checked");
    fireEvent.click(screen.getByRole("button",
      { name: "How this was checked" }));
    await waitFor(() => expect(screen.getByRole("dialog").textContent)
      .toContain("Server net pay"));
  });

  it("speaks Arabic with the same figure", async () => {
    savePrefs({ lang: "ar", theme: null });
    show();
    const box = await screen.findByTestId("server-check");
    expect(box.textContent).toContain("محسوب من السجلات المخزّنة");
    expect(box.textContent).toContain("يطابق أرقام الخادم");
    expect(box.textContent).toContain("933,730.94");
  });

  it("masks the amount while amounts are hidden", async () => {
    show({ hide: true });
    const box = await screen.findByTestId("server-check");
    await waitFor(() => expect(box.textContent).not.toContain("933,730.94"));
    expect(box.textContent).toContain("Matches the server figures");
  });

  it("shows the IT manager nothing: no one's pay", async () => {
    show({ role: "it" });
    await waitFor(() => expect(document.body.textContent)
      .not.toContain("933,730.94"));
    expect(screen.queryByTestId("server-check")).toBeNull();
  });
});
