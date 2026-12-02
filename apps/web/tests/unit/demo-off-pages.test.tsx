import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import {
  demoControlsFlag,
  demoControlsShown,
  setDemoControlsShown,
} from "../../src/demo/controls";
import {
  DemoProvider,
  INITIAL,
  useDemo,
  type DemoState,
  type Role,
} from "../../src/demo/state";
import { Home } from "../../src/home/Home";
import { MyExpenses } from "../../src/home/extra/MyExpenses";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { CommandPalette } from "../../src/shell/CommandPalette";
import { areasFor, mayOpen } from "../../src/nav/registry";
import { seatOf } from "../../src/nav/seats";
import { PeopleWorkspace } from "../../src/people/PeopleWorkspace";
import { loadPay } from "../../src/pay/load";
import { ThemeProvider } from "../../src/theme/ThemeProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/** The demo state of an employee seat, for the seat-based checks. */
const employeeState = (): DemoState => ({ ...INITIAL, role: "employee" });

// The switch is set for each test and restored after it.
beforeEach(() => setDemoControlsShown(false));
afterEach(() => {
  cleanup();
  setDemoControlsShown(null);
});

/** Signs in as a role before the page mounts, as the sign-in does. */
function Seat(p: { role: Role; children: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: p.role, meId: null,
      seatGrants: [], readOnly: false } as never);
    setReady(true);
  }, [dispatch, p.role]);
  return ready ? <>{p.children}</> : null;
}

function mount(role: Role, page: ReactNode): void {
  render(<ThemeProvider><LocaleProvider>
    <DemoProvider source={buildDemoSource()}>
      <ToastProvider><Seat role={role}>{page}</Seat></ToastProvider>
    </DemoProvider>
  </LocaleProvider></ThemeProvider>);
}

// What jsdom lacks and a browser has (as first-paint.tsx stubs them):
// the pages draw nothing without these, and nothing throws.
beforeAll(() => {
  class Observer {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
    takeRecords(): [] {
      return [];
    }
  }
  vi.stubGlobal("ResizeObserver", Observer);
  vi.stubGlobal("scrollTo", () => undefined);
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: false,
    media: q, onchange: null, addListener: () => undefined,
    removeListener: () => undefined, addEventListener: () => undefined,
    removeEventListener: () => undefined, dispatchEvent: () => false }));
});
afterAll(() => vi.unstubAllGlobals());

// jsdom has no modal dialogs: open and close them by the attribute.
if (typeof HTMLDialogElement.prototype.showModal !== "function") {
  HTMLDialogElement.prototype.showModal = function showModal(
    this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(
    this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
}

const LABELS = ["aria-label", "title", "placeholder", "alt"];

/** Everything a viewer can read: the text, and the labels of controls. */
function readable(): string {
  const bits = [document.body.textContent ?? ""];
  for (const el of Array.from(document.body.querySelectorAll("*"))) {
    for (const name of LABELS) bits.push(el.getAttribute(name) ?? "");
  }
  return bits.join(" ");
}

/** The controls and labels the switch removes, by their exact text. */
const DEMO_LABELS = ["Demo controls", "Demo reader", "Try a sample",
  "Demo: switch to", "Demo only"];

/** The first of these labels still on the page; or null. */
function demoLabelIn(): string | null {
  const text = readable();
  return DEMO_LABELS.find((x) => text.includes(x)) ?? null;
}

/** The shared container for demo-only controls is not rendered. */
const containers = (): number =>
  document.body.querySelectorAll("[data-demo-only]").length;

/** Waits for the page to draw, so an empty page cannot pass. Pages load
 * their chunks lazily, so the wait allows five seconds. */
async function settled(): Promise<void> {
  await waitFor(() => {
    expect((document.body.textContent ?? "").length).toBeGreaterThan(100);
  }, { timeout: 5000 });
}

describe("demo switch", () => {
  it("is on by default and off once set off", () => {
    setDemoControlsShown(null);
    expect(demoControlsShown()).toBe(true);
    setDemoControlsShown(false);
    expect(demoControlsShown()).toBe(false);
  });

  it("reads the build flag: off, OFF, false and 0 turn it off", () => {
    for (const v of ["off", "OFF", "false", "0"]) {
      expect(demoControlsFlag(v)).toBe(false);
    }
    for (const v of [undefined, "on"]) {
      expect(demoControlsFlag(v)).toBe(true);
    }
  });

  it("with the switch on, Home shows the demo box and label", async () => {
    setDemoControlsShown(true);
    mount("employee", <Home />);
    await settled();
    expect(containers()).toBeGreaterThan(0);
    expect(readable()).toContain("Demo controls");
  });

  it("with the switch on, the demo mailbox page is listed", () => {
    setDemoControlsShown(true);
    const ids = areasFor(seatOf(employeeState())).map((a) => a.id);
    expect(ids).toContain("me.demo-mailbox");
  });
});

// Allowed with the switch off, by the controller's ruling: the company's
// name and other seeded names (seed data, not controls), and the single
// truthful footer notice that the data is fictional. Nothing else in
// this section is exempt.
describe("with the demo switch off", () => {
  it("the employee's Home has no demo container or demo label", async () => {
    mount("employee", <Home />);
    await settled();
    expect(containers()).toBe(0);
    expect(demoLabelIn()).toBeNull();
  });

  it("My expenses: no demo container, sample helper or reader", async () => {
    await loadPay();
    mount("employee", <MyExpenses />);
    await settled();
    expect(containers()).toBe(0);
    expect(demoLabelIn()).toBeNull();
  });

  it("the People list has no demo container or demo label", async () => {
    mount("hr", <PeopleWorkspace />);
    await settled();
    expect(containers()).toBe(0);
    expect(demoLabelIn()).toBeNull();
  });

  it("the command bar offers no demo group and no switch command", async () => {
    mount("hr", <CommandPalette open={true} mode="go"
      onClose={() => undefined} />);
    await settled();
    expect(demoLabelIn()).toBeNull();
    const box = document.querySelector<HTMLInputElement>(
      "input[role='combobox']");
    expect(box).not.toBeNull();
    if (box !== null) fireEvent.change(box, { target: { value: "switch" } });
    expect(readable()).not.toContain("Demo: switch to");
    expect(readable()).not.toContain("Demo only");
  });

  it("the demo-only page is not listed, and its route is closed", () => {
    setDemoControlsShown(false);
    const seat = seatOf(employeeState());
    expect(areasFor(seat).map((a) => a.id)).not.toContain("me.demo-mailbox");
    expect(mayOpen(seat, { section: "notify-email", rest: ["mailbox"] }))
      .toBe(false);
  });
});
