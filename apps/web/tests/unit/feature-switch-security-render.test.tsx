import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { FeatureId } from "../../src/feature-switch/mirror";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { SignIn } from "../../src/shell/SignIn";
import { Setup } from "../../src/setup/Setup";
import { ToastProvider } from "../../src/ui/Toast";
import { source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();
afterEach(cleanup);

/** Turns the named Feature switches on (HR), then shows its children. */
function Switched(p: { on: FeatureId[]; children: ReactNode }) {
  const { dispatch } = useDemo();
  const { setLang } = useLocale();
  const [ready, setReady] = useState(false);
  const key = p.on.join(",");
  useEffect(() => {
    for (const feature of key === "" ? [] : key.split(",")) {
      dispatch({ type: "feature-switch", feature: feature as FeatureId,
        on: true, by: "emp-001", role: "hr", at: "2026-12-01" });
    }
    setLang("en");
    setReady(true);
  }, [dispatch, key, setLang]);
  return ready ? <>{p.children}</> : null;
}

function mount(on: FeatureId[], children: ReactNode) {
  return render(
    <LocaleProvider><DemoProvider source={source}><ToastProvider>
      <Switched on={on}>{children}</Switched>
    </ToastProvider></DemoProvider></LocaleProvider>);
}

const UAE_BUTTON = "Sign in with UAE Pass (Demo connector)";
const SMS_STEP = "Enter the code we send to your phone";

describe("sign-in screen: the mobile-code step", () => {
  it("omits the step while its switch is off, and signs in directly",
    async () => {
      const signedIn = vi.fn();
      mount([], <SignIn onSignedIn={signedIn} />);
      fireEvent.click((await screen.findAllByRole("button",
        { name: /Sign in as/ }))[0] as HTMLElement);
      expect(screen.queryByText(SMS_STEP)).toBeNull();
      expect(signedIn).toHaveBeenCalled();
    });

  it("shows the step once its switch is on, before signing in",
    async () => {
      const signedIn = vi.fn();
      mount(["sign-in-code"], <SignIn onSignedIn={signedIn} />);
      fireEvent.click((await screen.findAllByRole("button",
        { name: /Sign in as/ }))[0] as HTMLElement);
      expect(await screen.findByText(SMS_STEP)).toBeTruthy();
      expect(signedIn).not.toHaveBeenCalled();
    });
});

describe("sign-in screen: the UAE Pass button", () => {
  it("is omitted while its switch is off", async () => {
    mount([], <SignIn onSignedIn={() => undefined} />);
    await screen.findAllByRole("button", { name: /Sign in as/ });
    expect(screen.queryByRole("button", { name: UAE_BUTTON })).toBeNull();
  });

  it("is shown once its switch is on", async () => {
    mount(["uae-pass"], <SignIn onSignedIn={() => undefined} />);
    expect(await screen.findByRole("button", { name: UAE_BUTTON }))
      .toBeTruthy();
  });
});

describe("Setup: a typed URL for a switched-off security page", () => {
  const NOT_ON = /is not on for your company/;

  it("answers 'not on for your company' for each switched-off page",
    async () => {
      for (const rest of [["security", "ip"], ["security", "sign-in-code"],
        ["security", "support"], ["security", "uae-pass"]]) {
        const { unmount } = mount([], <Setup rest={rest} />);
        expect(await screen.findByText(NOT_ON), rest.join("/")).toBeTruthy();
        unmount();
      }
    });

  it("shows the page once its switch is on", async () => {
    mount(["ip-allow-list"], <Setup rest={["security", "ip"]} />);
    expect(await screen.findByText("Sign-in networks", { selector: "h1" }))
      .toBeTruthy();
    expect(screen.queryByText(NOT_ON)).toBeNull();
  });
});
