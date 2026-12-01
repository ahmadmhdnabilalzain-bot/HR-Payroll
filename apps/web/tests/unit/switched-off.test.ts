import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { createElement, Fragment, useEffect, useState,
  type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import type { DirEvent } from "@payroll/engine";
import { NC_DEFAULT_SETTING } from "@payroll/engine";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { DirView } from "../../src/directory-sync/DirView";
import { EsignProviderView } from "../../src/esign-provider/View";
import type { EpEvent } from "../../src/esign-provider/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import type { NcEvent } from "../../src/notice-channels/model";
import { NoticeView } from "../../src/notice-channels/NoticeView";
import { areasFor } from "../../src/nav/registry";
import {
  mirrorSwitched,
  resetSwitched,
  SWITCHED_OFF,
  type SwitchedId,
  switchedAreaOn,
} from "../../src/switched/mirror";
import { switchedFrom, type SwitchedSource } from "../../src/switched/state";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";

const ROLES: Role[] = ["hr", "gm", "it", "manager", "employee"];

/** Pages of the three switched features (a page listed only when on). */
const HIDDEN_WHILE_OFF = [
  "setup.directory-sync-run",
  "setup.directory-sync-log",
  "setup.notice-channels-log",
  "me.notice-channels",
  "people.esign-send",
  "people.esign-status",
];

/** The Setup entries that switch each feature on (listed while off). */
const SETUP_SWITCHES = [
  "setup.directory-sync",
  "setup.notice-channels",
  "setup.esign-provider",
];

const idsFor = (role: Role): string[] => areasFor(role).map((a) => a.id);

afterEach(() => resetSwitched());

describe("switched features are off by default: navigation", () => {
  it("lists no page of a switched feature for any role", () => {
    for (const role of ROLES) {
      const ids = idsFor(role);
      for (const id of HIDDEN_WHILE_OFF) {
        expect([role, id, ids.includes(id)]).toEqual([role, id, false]);
      }
    }
  });

  it("lists the three Setup switches for hr while off", () => {
    const ids = idsFor("hr");
    for (const id of SETUP_SWITCHES) {
      expect([id, ids.includes(id)]).toEqual([id, true]);
    }
  });

  it("turning one feature on shows only that feature's pages", () => {
    mirrorSwitched({ ...SWITCHED_OFF, "directory-sync": true });
    const ids = idsFor("hr");
    expect(ids).toContain("setup.directory-sync-run");
    expect(ids).toContain("setup.directory-sync-log");
    expect(ids).not.toContain("setup.notice-channels-log");
    expect(ids).not.toContain("me.notice-channels");
    expect(ids).not.toContain("people.esign-send");
    expect(ids).not.toContain("people.esign-status");
  });

  it("turning all three on shows every page for hr", () => {
    mirrorSwitched({ "directory-sync": true, "notice-channels": true,
      "esign-provider": true });
    const ids = idsFor("hr");
    for (const id of HIDDEN_WHILE_OFF) expect(ids).toContain(id);
  });

  it("keeps a feature's Setup page listed while its switch is off", () => {
    const setup = { section: "directory-sync" as const, rest: ["setup"] };
    expect(switchedAreaOn(setup)).toBe(true);
    expect(switchedAreaOn({ section: "directory-sync",
      rest: ["run"] })).toBe(false);
  });
});

describe("switchedFrom reads each switch from its log", () => {
  const empty: SwitchedSource = { dirLog: [],
    noticeChannels: { log: [] }, epLog: [] };

  it("is off for a fresh store with empty logs", () => {
    expect(switchedFrom(empty)).toEqual(SWITCHED_OFF);
  });

  it("reads on after a setting event is in each log", () => {
    const dirLog = [{ seq: 1, kind: "setting", on: true,
      connector: "directory-a", by: "emp-001", role: "hr",
      at: "2026-12-01" }] as unknown as DirEvent[];
    const noticeLog = [{ seq: 1, kind: "setting",
      setting: { ...NC_DEFAULT_SETTING, on: true }, by: "emp-001",
      on: "2026-12-01" }] as unknown as NcEvent[];
    const epLog = [{ seq: 1, kind: "setting", enabled: true,
      time: "10:00", by: "emp-001", on: "2026-12-01" }] as unknown as
      EpEvent[];
    expect(switchedFrom({ dirLog, noticeChannels: { log: noticeLog },
      epLog })).toEqual({ "directory-sync": true,
      "notice-channels": true, "esign-provider": true });
  });

  it("reads each switch on its own: a later off turns it off", () => {
    const dirLog = [
      { seq: 1, kind: "setting", on: true, connector: "directory-a",
        by: "emp-001", role: "hr", at: "2026-12-01" },
      { seq: 2, kind: "setting", on: false, connector: "directory-a",
        by: "emp-001", role: "hr", at: "2026-12-02" },
    ] as unknown as DirEvent[];
    expect(switchedFrom({ ...empty, dirLog })["directory-sync"])
      .toBe(false);
  });
});

/** The setting event each switch's own screen writes (switch on). */
const SETTING_ON: Record<SwitchedId, { type: string; event: unknown }> = {
  "directory-sync": { type: "dir-log", event: { kind: "setting", on: true,
    connector: "directory-a", by: "emp-001", role: "hr",
    at: "2026-12-01" } },
  "notice-channels": { type: "nc-log", event: { kind: "setting",
    setting: { ...NC_DEFAULT_SETTING, on: true }, by: "emp-001",
    on: "2026-12-01" } },
  "esign-provider": { type: "esign-provider-log", event: { kind: "setting",
    enabled: true, by: "emp-001", on: "2026-12-01", time: "10:00" } },
};

/** Writes each listed switch on, once, before its children show. */
function Turn(p: { on: SwitchedId[]; children: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    for (const f of p.on) dispatch(SETTING_ON[f] as never);
    setReady(true);
    // The switches are written once, at mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ready ? createElement(Fragment, null, p.children) : null;
}

/** A view under the app's providers, for a seat, with switches on. */
function mount(el: ReactNode, role: Role, on: SwitchedId[] = []) {
  const inner = createElement(Turn, { on, children: el });
  const seat = createElement(As, { role: role as Role, children: inner });
  const toast = createElement(ToastProvider, { children: seat });
  const demo = createElement(DemoProvider, { source, children: toast });
  return render(createElement(LocaleProvider, { children: demo }));
}

const NOT_ON = /is not on for your company/;

describe("switched features off: a route refuses by URL (rendered)", () => {
  afterEach(() => {
    cleanup();
    resetSwitched();
  });

  it("directory sync: run and log show not-on while off", async () => {
    mount(createElement(DirView, { rest: ["run"] }), "hr");
    expect(await screen.findByText(NOT_ON)).toBeTruthy();
    cleanup();
    mount(createElement(DirView, { rest: ["log"] }), "hr");
    expect(await screen.findByText(NOT_ON)).toBeTruthy();
  });

  it("chat notices: my page and the log show not-on while off", async () => {
    mount(createElement(NoticeView, { rest: [] }), "employee");
    expect(await screen.findByText(NOT_ON)).toBeTruthy();
    cleanup();
    mount(createElement(NoticeView, { rest: ["log"] }), "hr");
    expect(await screen.findByText(NOT_ON)).toBeTruthy();
  });

  it("signature providers: send and status show not-on while off",
    async () => {
      mount(createElement(EsignProviderView, { rest: ["send"] }), "hr");
      expect(await screen.findByText(NOT_ON)).toBeTruthy();
      cleanup();
      mount(createElement(EsignProviderView, { rest: ["status"] }), "hr");
      expect(await screen.findByText(NOT_ON)).toBeTruthy();
    });

  it("the Setup pages open while off, with their switch and no not-on",
    async () => {
      const cases: [SwitchedId, React.ReactElement][] = [
        ["directory-sync", createElement(DirView, { rest: ["setup"] })],
        ["notice-channels", createElement(NoticeView, { rest: ["setup"] })],
        ["esign-provider", createElement(EsignProviderView,
          { rest: ["setup"] })],
      ];
      for (const [, el] of cases) {
        const { container } = mount(el, "hr");
        await waitFor(() => expect(container.querySelector(
          'input[type="checkbox"],[role="switch"]')).not.toBeNull());
        expect(screen.queryByText(NOT_ON)).toBeNull();
        cleanup();
      }
    });

  it("with the switch on, the run, log and send pages show no not-on",
    async () => {
      const cases: [SwitchedId, React.ReactElement][] = [
        ["directory-sync", createElement(DirView, { rest: ["run"] })],
        ["directory-sync", createElement(DirView, { rest: ["log"] })],
        ["notice-channels", createElement(NoticeView, { rest: ["log"] })],
        ["esign-provider", createElement(EsignProviderView,
          { rest: ["send"] })],
      ];
      for (const [feature, el] of cases) {
        const { container } = mount(el, "hr", [feature]);
        await waitFor(() => expect(container.childNodes.length)
          .toBeGreaterThan(0));
        await waitFor(() => expect(screen.queryByText(NOT_ON)).toBeNull());
        expect(container.textContent).not.toMatch(NOT_ON);
        cleanup();
      }
    });
});
