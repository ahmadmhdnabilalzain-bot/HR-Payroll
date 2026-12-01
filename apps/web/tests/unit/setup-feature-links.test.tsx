import { cleanup, render } from "@testing-library/react";
import { createElement, Fragment, useEffect, useState,
  type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { FEATURE_OFF, mirrorFeatures, resetFeatures, type FeatureId }
  from "../../src/feature-switch/mirror";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { VIEWS } from "../../src/views";
import { As, source } from "../helpers/show";

/**
 * A feature's Setup page links only into that feature's own pages, and
 * only while the feature's switch is on. With the switch off the page
 * shows its description and switch alone: a link there would lead to
 * a "not on for your company" page.
 */

afterEach(() => {
  cleanup();
  resetFeatures();
});

/** Writes each listed switch on once, before the page shows. */
function Turn(p: { on: FeatureId[]; children: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    for (const feature of p.on) {
      dispatch({ type: "feature-switch", feature, on: true,
        by: "emp-001", role: "hr", at: "2026-12-01" });
    }
    setReady(true);
    // The switches are written once, at mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ready ? createElement(Fragment, null, p.children) : null;
}

/** The Setup page of a section, for HR, under the app's providers. */
function mountSetup(section: string, on: FeatureId[]) {
  const View = VIEWS[section as keyof typeof VIEWS];
  if (View === undefined) throw new Error(`no view ${section}`);
  const page = createElement(View, { rest: ["setup"] } as never);
  const inner = createElement(Turn, { on, children: page });
  const seat = createElement(As, { role: "hr", children: inner });
  const toast = createElement(ToastProvider, { children: seat });
  const demo = createElement(DemoProvider, { source, children: toast });
  return render(createElement(LocaleProvider, { children: demo }));
}

describe("directory sync: the Setup page links only while on", () => {
  it("shows no link to run or log while the switch is off", () => {
    mirrorFeatures({ ...FEATURE_OFF });
    const { container } = mountSetup("directory-sync", []);
    expect(container.querySelector("a[href='#/directory-sync/run']"))
      .toBeNull();
    expect(container.querySelector("a[href='#/directory-sync/log']"))
      .toBeNull();
    // The switch itself is still there.
    expect(container.querySelector("[data-feature='directory-sync']"))
      .not.toBeNull();
    // And nothing else: no connectors, mapping or rules while off.
    expect(container.querySelectorAll("select, input[type='radio']")
      .length).toBe(0);
  });

  it("shows the links to run and log once the switch is on", () => {
    const { container } = mountSetup("directory-sync",
      ["directory-sync"]);
    expect(container.querySelector("a[href='#/directory-sync/run']"))
      .not.toBeNull();
    expect(container.querySelector("a[href='#/directory-sync/log']"))
      .not.toBeNull();
    expect(container.querySelectorAll("select, input[type='radio']")
      .length).toBeGreaterThan(0);
  });
});
