import { act, cleanup, fireEvent, render, screen }
  from "@testing-library/react";
import type { ReactNode } from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { SessionClockContext } from "../../src/session/clock";
import type { Clock } from "../../src/session/machine";
import { LongSessionNotice } from "../../src/session/LongSessionNotice";
import { SessionReminder } from "../../src/session/SessionReminder";
import { clearSince, SINCE_KEY } from "../../src/session/since";
import { setTenantConfig } from "../../src/tenant/tenant";
import { CLOCK } from "../helpers/session-clock";
import { As, source } from "../helpers/show";
import { withSession } from "../helpers/session-tenant";
import { freshStory } from "../helpers/story";

/**
 * The reminder, rendered: the dialog's attributes, its focus, Escape,
 * the countdown's announcements, the mask, the sign-out and the notice.
 * Fake timers; the fake channel stands for the other tabs.
 */
const MIN = 60_000;

// jsdom has no modal dialog: a stand-in that opens and closes it.
const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

/** A BroadcastChannel whose instances hear each other, synchronously. */
class FakeChannel {
  static all = new Set<FakeChannel>();
  onmessage: ((e: MessageEvent) => void) | null = null;
  constructor(public name: string) {
    FakeChannel.all.add(this);
  }
  postMessage(data: unknown): void {
    for (const c of FakeChannel.all) {
      if (c !== this && c.name === this.name) {
        c.onmessage?.({ data } as MessageEvent);
      }
    }
  }
  close(): void {
    FakeChannel.all.delete(this);
  }
}

/** The app's providers, with the page's clock (main.tsx makes it). */
function Page(p: { clock?: Clock | null; children: ReactNode }) {
  return (
    <LocaleProvider>
      <DemoProvider source={source}>
        <SessionClockContext.Provider
          value={p.clock === undefined ? CLOCK : p.clock}>
          {p.children}
        </SessionClockContext.Provider>
      </DemoProvider>
    </LocaleProvider>);
}

function Probe() {
  const { state } = useDemo();
  return <p data-testid="probe">
    {`in=${state.signedIn} hide=${state.hideAmounts}`}</p>;
}

function show(o: { hide?: boolean; logout?: () => Promise<void>;
  signedIn?: boolean } = {}) {
  const logout = o.logout ?? vi.fn(() => Promise.resolve());
  render(
    <Page>
      {o.signedIn === false ? <>
        <SessionReminder logout={logout} /><Probe /></>
        : <As role="hr" hide={o.hide === true}>
          <button type="button">Opener</button>
          <Probe />
          <SessionReminder logout={logout} />
        </As>}
    </Page>);
  return logout;
}

const probe = (): string => screen.getByTestId("probe").textContent ?? "";
const run = (ms: number): void => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};
/** Another tab, as the fake channel sees it: it speaks inside act. */
function otherTab(): FakeChannel {
  const tab = new FakeChannel("session-reminder");
  const send = tab.postMessage.bind(tab);
  tab.postMessage = (data) => {
    act(() => send(data));
  };
  return tab;
}

beforeEach(() => {
  freshStory();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-29T08:00:00Z"));
  vi.stubGlobal("BroadcastChannel", FakeChannel);
  withSession({ enabled: true, settings: {} });
});
afterEach(() => {
  cleanup();
  FakeChannel.all.clear();
  clearSince();
  setTenantConfig(null);
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("the dialog", () => {
  it("is not there while the person is working", () => {
    show();
    run(9 * MIN);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("is a labelled, described, modal alert dialog", () => {
    show();
    run(10 * MIN);
    const d = screen.getByRole("alertdialog", { name: "Still there?" });
    expect(d.getAttribute("aria-modal")).toBe("true");
    expect(d.hasAttribute("open")).toBe(true);
    const by = d.getAttribute("aria-describedby") ?? "";
    expect(document.getElementById(by)?.textContent).toContain(
      "no activity for a while");
    expect(screen.getByRole("button", { name: "Stay signed in" }))
      .toBeTruthy();
    expect(screen.getByRole("button", { name: "Sign out now" }))
      .toBeTruthy();
  });

  it("shows the time left, hidden from assistive technology", () => {
    show();
    run(10 * MIN);
    const left = screen.getByText("Signing out in 1:00");
    expect(left.getAttribute("aria-hidden")).toBe("true");
    run(15_000);
    expect(screen.getByText("Signing out in 0:45")).toBeTruthy();
  });

  it("moves focus in, and gives it back when it goes", () => {
    show();
    const opener = screen.getByRole("button", { name: "Opener" });
    opener.focus();
    run(10 * MIN);
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Stay signed in" }));
    fireEvent.click(screen.getByRole("button", { name: "Stay signed in" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("takes Escape as Stay signed in", () => {
    show();
    run(10 * MIN);
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(probe()).toContain("in=true");
    // The idle time starts again from the answer.
    run(9 * MIN);
    expect(screen.queryByRole("alertdialog")).toBeNull();
    run(MIN);
    expect(screen.getByRole("alertdialog")).toBeTruthy();
  });

  it("takes the dialog's own cancel as Stay signed in", () => {
    show();
    run(10 * MIN);
    fireEvent(screen.getByRole("alertdialog"),
      new Event("cancel", { cancelable: true }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("is not closed by activity in the same tab", () => {
    show();
    run(10 * MIN);
    fireEvent.pointerMove(document.body);
    fireEvent.keyDown(document.body, { key: "a" });
    expect(screen.getByRole("alertdialog")).toBeTruthy();
  });
});

describe("what a screen reader is told", () => {
  const said = (): string =>
    screen.getByRole("status").textContent ?? "";

  it("speaks at the start, 30 and 10 seconds, not every second", () => {
    show();
    run(10 * MIN);
    expect(said()).toBe("Signing out in 60 seconds.");
    const log: string[] = [said()];
    for (let i = 0; i < 59; i++) {
      run(1000);
      if (said() !== log[log.length - 1]) log.push(said());
    }
    expect(log).toEqual(["Signing out in 60 seconds.",
      "Signing out in 30 seconds.", "Signing out in 10 seconds."]);
  });

  it("is a polite live region apart from the number on screen", () => {
    show();
    run(10 * MIN);
    const live = screen.getByRole("status");
    expect(live.getAttribute("aria-live")).toBe("polite");
    expect(live.classList.contains("visually-hidden")).toBe(true);
    expect(live.textContent).not.toMatch(/\d:\d\d/);
  });
});

describe("amounts", () => {
  it("are hidden while it is up, and as they were after Stay", () => {
    show();
    expect(probe()).toBe("in=true hide=false");
    run(10 * MIN);
    expect(probe()).toBe("in=true hide=true");
    fireEvent.click(screen.getByRole("button", { name: "Stay signed in" }));
    expect(probe()).toBe("in=true hide=false");
  });

  it("stay hidden when the person had hidden them", () => {
    show({ hide: true });
    expect(probe()).toBe("in=true hide=true");
    run(10 * MIN);
    expect(probe()).toBe("in=true hide=true");
    fireEvent.click(screen.getByRole("button", { name: "Stay signed in" }));
    expect(probe()).toBe("in=true hide=true");
  });
});

describe("signing out", () => {
  it("happens when nobody answers, and clears the session too", () => {
    const logout = show();
    run(10 * MIN + 59_000);
    expect(probe()).toContain("in=true");
    expect(logout).not.toHaveBeenCalled();
    run(1000);
    expect(probe()).toBe("in=false hide=false");
    expect(logout).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("Sign out now signs out at once", () => {
    const logout = show();
    run(10 * MIN + 5000);
    fireEvent.click(screen.getByRole("button", { name: "Sign out now" }));
    expect(probe()).toBe("in=false hide=false");
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it("is not held back by a logout that fails", async () => {
    const logout = vi.fn(() => Promise.reject(new Error("offline")));
    show({ logout });
    run(10 * MIN);
    fireEvent.click(screen.getByRole("button", { name: "Sign out now" }));
    expect(probe()).toContain("in=false");
    await act(async () => {
      await Promise.resolve();
    });
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it("is not held back by a logout that throws", () => {
    const logout = vi.fn(() => {
      throw new Error("no client");
    });
    show({ logout: logout as unknown as () => Promise<void> });
    run(10 * MIN + 60_000);
    expect(probe()).toContain("in=false");
  });

  it("works in the demo, where no API client is mounted", () => {
    render(
      <Page>
        <As role="hr"><Probe /><SessionReminder /></As>
      </Page>);
    run(10 * MIN + 60_000);
    expect(probe()).toContain("in=false");
  });

  it("does nothing where no page clock is given", () => {
    render(
      <Page clock={null}>
        <As role="hr"><Probe /><SessionReminder /></As>
      </Page>);
    run(3 * 60 * MIN);
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(probe()).toBe("in=true hide=false");
  });

  it("is not reminded when nobody is signed in", () => {
    show({ signedIn: false });
    run(60 * MIN);
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(probe()).toBe("in=false hide=false");
  });
});

describe("other tabs", () => {
  it("activity there postpones the reminder here", () => {
    show();
    const tab = otherTab();
    run(9 * MIN);
    tab.postMessage({ type: "activity", at: Date.now() });
    run(9 * MIN);
    expect(screen.queryByRole("alertdialog")).toBeNull();
    run(MIN);
    expect(screen.getByRole("alertdialog")).toBeTruthy();
  });

  it("Stay there closes the dialog here and puts the mask back", () => {
    show();
    const tab = otherTab();
    run(10 * MIN + 10_000);
    expect(probe()).toContain("hide=true");
    tab.postMessage({ type: "stay", at: Date.now() });
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(probe()).toBe("in=true hide=false");
  });

  it("a sign-out there signs out here, with no second logout", () => {
    const logout = show();
    const tab = otherTab();
    run(10 * MIN + 10_000);
    tab.postMessage({ type: "out" });
    expect(probe()).toBe("in=false hide=false");
    expect(logout).not.toHaveBeenCalled();
  });

  it("tells the others when it signs out", () => {
    show();
    const tab = otherTab();
    const heard: unknown[] = [];
    tab.onmessage = (e) => heard.push(e.data);
    run(10 * MIN + 60_000);
    expect(heard).toContainEqual({ type: "out" });
  });

  it("works with no channel at all", () => {
    vi.stubGlobal("BroadcastChannel", undefined);
    show();
    run(10 * MIN);
    expect(screen.getByRole("alertdialog")).toBeTruthy();
  });
});

describe("what the tenant sets", () => {
  it("uses its own idle time and countdown", () => {
    withSession({ enabled: true, settings: { idleMinutes: 2,
      countdownSeconds: 20 } });
    show();
    run(2 * MIN - 1);
    expect(screen.queryByRole("alertdialog")).toBeNull();
    run(1);
    expect(screen.getByText("Signing out in 0:20")).toBeTruthy();
    run(20_000);
    expect(probe()).toContain("in=false");
  });

  it("is silent when the module is off", () => {
    withSession({ enabled: false, settings: {} });
    show();
    run(3 * 60 * MIN);
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(probe()).toBe("in=true hide=false");
  });
});

describe("the long-session notice", () => {
  function notice(): void {
    render(<Page><As role="hr"><LongSessionNotice /></As></Page>);
  }
  const since = (ms: number): void =>
    localStorage.setItem(SINCE_KEY, String(Date.now() - ms));

  it("says since when, once the stretch is long", () => {
    since(9 * 60 * MIN);
    notice();
    const n = screen.getByRole("status", { name: "Sign-in reminder" });
    expect(n.textContent).toContain(
      "You have been signed in since 03:00. Sign out when you leave.");
  });

  it("is not there before the stretch is long", () => {
    since(7 * 60 * MIN);
    notice();
    expect(screen.queryByRole("status")).toBeNull();
    act(() => {
      vi.advanceTimersByTime(61 * MIN);
    });
    expect(screen.getByRole("status")).toBeTruthy();
  });

  it("can be dismissed", () => {
    since(9 * 60 * MIN);
    notice();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("starts again when the mark is from an earlier day", () => {
    since(30 * 60 * MIN);
    notice();
    expect(screen.queryByRole("status")).toBeNull();
    expect(localStorage.getItem(SINCE_KEY)).toBe(String(Date.now()));
  });

  it("starts the clock now when there is no mark", () => {
    notice();
    expect(screen.queryByRole("status")).toBeNull();
    expect(localStorage.getItem(SINCE_KEY)).toBe(String(Date.now()));
  });

  it("follows the tenant's hours, and the module switch", () => {
    withSession({ enabled: true, settings: { longSessionHours: 2 } });
    since(3 * 60 * MIN);
    notice();
    expect(screen.getByRole("status")).toBeTruthy();
    cleanup();
    withSession({ enabled: false, settings: {} });
    since(9 * 60 * MIN);
    notice();
    expect(screen.queryByRole("status")).toBeNull();
  });
});

describe("motion", () => {
  it("animates only when the person has not asked for less", () => {
    const css = readFileSync(join(__dirname, "..", "..", "src", "session",
      "session.module.css"), "utf8");
    const outside = css.replace(
      /@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}\n/,
      "");
    expect(css).toContain("prefers-reduced-motion: no-preference");
    expect(outside).not.toMatch(/animation:|transition:/);
  });
});
