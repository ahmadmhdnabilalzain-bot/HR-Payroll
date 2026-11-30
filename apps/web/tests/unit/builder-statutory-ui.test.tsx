import { cleanup, fireEvent, render, screen, waitFor }
  from "@testing-library/react";
import { Suspense, useEffect, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { StatutoryPage } from "../../src/reports/builder/Statutory";
import { FIXED_NOTE } from "../../src/reports/builder/statutory/templates";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();
afterEach(cleanup);
const source = buildDemoSource();

function Steps(p: { role: Role; hide: boolean; lang: "en" | "ar";
  children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const { setLang } = useLocale();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: p.role, meId: null,
      seatGrants: [] } as never);
    dispatch({ type: "rb-set", on: true });
    if (p.hide) dispatch({ type: "toggle-amounts" });
    setLang(p.lang);
    setReady(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ready ? <>{p.children}</> : null;
}

const show = (role: Role, o: { hide?: boolean; lang?: "en" | "ar" } = {}) =>
  render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <Steps role={role} hide={o.hide === true} lang={o.lang ?? "en"}>
            <Suspense fallback={null}><StatutoryPage /></Suspense>
          </Steps>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);

describe("the statutory layouts page", () => {
  it("shows the list, the preview and the fixed note", async () => {
    show("hr");
    await waitFor(() => expect(screen.getByRole("heading",
      { name: "Statutory layouts" })).toBeTruthy());
    expect(document.body.textContent).toContain(
      "Employee register with nationality, job and joining date");
    expect(document.body.textContent).toContain(FIXED_NOTE.en);
    expect(document.body.textContent).toContain("Prepared by");
    expect(document.body.textContent).toContain("Reviewed by");
    expect(document.body.textContent).not.toMatch(/approved|compliant/i);
  });

  it("shows no money to IT on the pay layouts", async () => {
    show("it");
    await waitFor(() => expect(screen.getByText("Statutory layouts"))
      .toBeTruthy());
    fireEvent.click(screen.getByText("Monthly salary payments by bank"));
    await waitFor(() => expect(document.body.textContent)
      .toContain("Salary payments for the month"));
    expect(document.body.textContent).not.toMatch(/\d{1,3},\d{3}\.\d{2}/);
  });

  it("masks amounts while Hide amounts is on", async () => {
    show("hr", { hide: true });
    await waitFor(() => expect(screen.getByText("Statutory layouts"))
      .toBeTruthy());
    fireEvent.click(screen.getByText("End-of-service settlement register"));
    await waitFor(() => expect(document.body.textContent)
      .toContain("End-of-service settlements"));
    expect(document.body.textContent).not.toMatch(/\d{1,3},\d{3}\.\d{2}/);
  });

  it("reads in Arabic with the fixed note", async () => {
    show("hr", { lang: "ar" });
    await waitFor(() => expect(document.body.textContent)
      .toContain(FIXED_NOTE.ar));
    expect(document.documentElement.dir).toBe("rtl");
    expect(document.body.textContent).toContain("تخطيطات الجهات الرسمية");
  });
});
