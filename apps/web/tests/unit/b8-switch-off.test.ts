import { cleanup, render, screen } from "@testing-library/react";
import { createElement, Fragment, useEffect, useState,
  type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { FEATURE_OFF, mirrorFeatures, resetFeatures, type FeatureId }
  from "../../src/feature-switch/mirror";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { areasFor } from "../../src/nav/registry";
import { ToastProvider } from "../../src/ui/Toast";
import { VIEWS } from "../../src/views";
import { As, source } from "../helpers/show";

const ROLES: Role[] = ["hr", "gm", "it", "manager", "employee"];

/** Pages of the three B8 features: listed only while their switch is on. */
const HIDDEN_WHILE_OFF = [
  "setup.directory-sync-run",
  "setup.directory-sync-log",
  "setup.notice-channels-log",
  "me.notice-channels",
  "people.esign-send",
  "people.esign-status",
];

/** Each feature's own Setup entry: where its switch is, always listed. */
const SETUP_SWITCHES = [
  "setup.directory-sync",
  "setup.notice-channels",
  "setup.esign-provider",
];

const idsFor = (role: Role): string[] => areasFor(role).map((a) => a.id);

afterEach(() => resetFeatures());

describe("B8 switches are off by default: navigation", () => {
  it("lists no page of a B8 feature for any seat", () => {
    for (const role of ROLES) {
      const ids = idsFor(role);
      for (const id of HIDDEN_WHILE_OFF) {
        expect([role, id, ids.includes(id)]).toEqual([role, id, false]);
      }
    }
  });

  it("lists each feature's Setup switch for hr while off", () => {
    const ids = idsFor("hr");
    for (const id of SETUP_SWITCHES) {
      expect([id, ids.includes(id)]).toEqual([id, true]);
    }
  });

  it("turning one feature on lists only that feature's pages", () => {
    mirrorFeatures({ ...FEATURE_OFF, "directory-sync": true });
    const ids = idsFor("hr");
    expect(ids).toContain("setup.directory-sync-run");
    expect(ids).toContain("setup.directory-sync-log");
    expect(ids).not.toContain("setup.notice-channels-log");
    expect(ids).not.toContain("me.notice-channels");
    expect(ids).not.toContain("people.esign-send");
    expect(ids).not.toContain("people.esign-status");
  });

  it("turning all three on lists every B8 page for hr", () => {
    mirrorFeatures({ ...FEATURE_OFF, "directory-sync": true,
      "notice-channels": true, "esign-provider": true });
    const ids = idsFor("hr");
    for (const id of HIDDEN_WHILE_OFF) expect(ids).toContain(id);
  });
});

/** Writes each listed feature's switch on, once, before children show. */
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

/** A view under the app's providers, for a seat, with switches on. */
function mount(el: ReactNode, role: Role, on: FeatureId[] = []) {
  const inner = createElement(Turn, { on, children: el });
  const seat = createElement(As, { role, children: inner });
  const toast = createElement(ToastProvider, { children: seat });
  const demo = createElement(DemoProvider, { source, children: toast });
  return render(createElement(LocaleProvider, { children: demo }));
}

const NOT_ON = /is not on for your company/;
const view = (section: string, rest: string[]) => {
  const View = VIEWS[section as keyof typeof VIEWS];
  if (View === undefined) throw new Error(`no view ${section}`);
  return createElement(View, { rest } as never);
};

describe("B8 switches off: a route refuses by URL (rendered)", () => {
  afterEach(() => cleanup());

  it("directory sync: run and log show not-on while off", async () => {
    mount(view("directory-sync", ["run"]), "hr");
    expect(await screen.findByText(NOT_ON)).toBeTruthy();
    cleanup();
    mount(view("directory-sync", ["log"]), "hr");
    expect(await screen.findByText(NOT_ON)).toBeTruthy();
  });

  it("chat notices: my page and the log show not-on while off", async () => {
    mount(view("notice-channels", []), "employee");
    expect(await screen.findByText(NOT_ON)).toBeTruthy();
    cleanup();
    mount(view("notice-channels", ["log"]), "hr");
    expect(await screen.findByText(NOT_ON)).toBeTruthy();
  });

  it("signature providers: send and status show not-on while off",
    async () => {
      mount(view("esign-provider", ["send"]), "hr");
      expect(await screen.findByText(NOT_ON)).toBeTruthy();
      cleanup();
      mount(view("esign-provider", ["status"]), "hr");
      expect(await screen.findByText(NOT_ON)).toBeTruthy();
    });

  it("the Setup routes stay open while off, with the feature's switch",
    async () => {
      const cases: [FeatureId, string][] = [
        ["directory-sync", "directory-sync"],
        ["notice-channels", "notice-channels"],
        ["esign-provider", "esign-provider"],
      ];
      for (const [feature, section] of cases) {
        const { container } = mount(view(section, ["setup"]), "hr");
        expect(screen.queryByText(NOT_ON)).toBeNull();
        expect(container.querySelector(`[data-feature="${feature}"]`))
          .not.toBeNull();
        cleanup();
      }
    });

  it("with the switch on, the same pages open with no not-on", async () => {
    const cases: [FeatureId, string, string[]][] = [
      ["directory-sync", "directory-sync", ["run"]],
      ["directory-sync", "directory-sync", ["log"]],
      ["notice-channels", "notice-channels", ["log"]],
      ["esign-provider", "esign-provider", ["send"]],
    ];
    for (const [feature, section, rest] of cases) {
      const { container } = mount(view(section, rest), "hr", [feature]);
      expect(container.textContent).not.toMatch(NOT_ON);
      cleanup();
    }
  });
});
