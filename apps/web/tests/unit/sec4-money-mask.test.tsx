import { act, cleanup, render, screen } from "@testing-library/react";
import { createElement, Suspense, useEffect, useState,
  type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { buildSandboxSource, type SandboxDraft }
  from "../../src/demo/data/sandbox";
import type { SandboxDraftSpec } from "../../src/demo/sandbox-state";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { Sandbox } from "../../src/pay/sandbox/Sandbox";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

/**
 * SEC-4: every money figure on the pay-structure sandbox is masked while
 * amounts are hidden, the pension cell's employer cost included. The
 * pension cell is the one written as text (a cost plus a phrase), so it
 * is the cell that would leak if the mask were lost.
 */
useFreshStory();
afterEach(cleanup);

/** Puts a draft in the sandbox before the page mounts. */
function Pick(p: { draft: SandboxDraftSpec; children: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sandbox-pick", draft: p.draft } as never);
    setReady(true);
  }, [dispatch, p.draft]);
  return ready ? createElement("div", null, p.children) : null;
}

async function showSandbox(hide: boolean, draft: SandboxDraft) {
  let r!: ReturnType<typeof render>;
  await act(async () => {
    r = render(
      <LocaleProvider>
        <DemoProvider source={source}>
          <ToastProvider>
            <As role="hr" hide={hide}>
              <Pick draft={draft as SandboxDraftSpec}>
                <Suspense fallback={null}>
                  <Sandbox />
                </Suspense>
              </Pick>
            </As>
          </ToastProvider>
        </DemoProvider>
      </LocaleProvider>);
  });
  await screen.findByRole("heading", { level: 1 });
  return r;
}

/** The pension cell: the employer-cost cell that names the pension. */
function pensionCell(container: HTMLElement): string {
  const cell = [...container.querySelectorAll<HTMLElement>("td[data-label]")]
    .find((td) => (td.textContent ?? "").includes("pension"));
  if (cell === undefined) throw new Error("no pension cell on the page");
  return cell.textContent ?? "";
}

describe("sandbox pension cell", () => {
  const sb = buildSandboxSource();
  const found = sb.options.presets.map((p) => p.draft).flatMap((d) => {
    const row = sb.run(d).rows.find((r) => r.pensionNotComputed);
    return row === undefined ? [] : [{ draft: d,
      cost: row.display.employerCost }];
  })[0];

  it("shows the employer cost while amounts are shown", async () => {
    expect(found).toBeDefined();
    const { container } = await showSandbox(false, found!.draft);
    expect(pensionCell(container)).toContain(found!.cost);
  });

  it("masks the employer cost while amounts are hidden", async () => {
    expect(found).toBeDefined();
    const { container } = await showSandbox(true, found!.draft);
    const text = pensionCell(container);
    expect(text).toContain("pension");
    expect(text).not.toContain(found!.cost);
  });
});
