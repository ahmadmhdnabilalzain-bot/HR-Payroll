import { fireEvent, render, screen } from "@testing-library/react";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadRunSource } from "../../src/demo/data/run-load";
import { runApprovalId } from "../../src/demo/derive";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { createT } from "../../src/i18n/t";
import { downloadText } from "../../src/lib/download";
import { DownloadAction } from "../../src/payrun/RunBar";

vi.mock("../../src/lib/download", () => ({ downloadText: vi.fn(),
  downloadBytes: vi.fn() }));

const t = createT("en");
const source = buildDemoSource();

/** The run signed off (so the file is open), amounts shown or hidden. */
function Ready(p: { hide: boolean; children: ReactNode }) {
  const { data, dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = runApprovalId(data);
    if (id !== null) dispatch({ type: "decide", id, verdict: "approve" });
    if (p.hide) dispatch({ type: "toggle-amounts" });
    setReady(true);
  }, [data, dispatch, p.hide]);
  return ready ? <>{p.children}</> : null;
}

const show = (hide: boolean) => render(
  <LocaleProvider><DemoProvider source={source}>
    <Ready hide={hide}><Suspense fallback={null}>
      <DownloadAction /></Suspense></Ready>
  </DemoProvider></LocaleProvider>);

describe("the salary file while amounts are hidden", () => {
  // The run chunk is lazy: have it loaded before the first render.
  beforeAll(async () => {
    await loadRunSource();
  }, 30_000);
  beforeEach(() => vi.mocked(downloadText).mockClear());

  it("downloads when amounts are shown", async () => {
    show(false);
    const b = await screen.findByRole("button",
      { name: t("payrun.download") }, { timeout: 8000 });
    expect((b as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(b);
    expect(downloadText).toHaveBeenCalledTimes(1);
  });

  it("is refused, with the reason, while Hide amounts is on", async () => {
    show(true);
    const b = await screen.findByRole("button", {
      name: new RegExp(t("tpl.hiddenCsv")) }, { timeout: 8000 }) as
      HTMLButtonElement;
    expect(b.disabled).toBe(true);
    expect(b.title).toBe(t("tpl.hiddenCsv"));
    fireEvent.click(b);
    expect(downloadText).not.toHaveBeenCalled();
  });
});
