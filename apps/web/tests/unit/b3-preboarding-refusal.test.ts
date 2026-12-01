import { cleanup, render, screen } from "@testing-library/react";
import { createElement as h, Fragment, useEffect, useState,
  type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { mayOpen } from "../../src/nav/registry";
import type { AreaRoute } from "../../src/nav/types";
import { FEATURE_OFF, type FeatureOn, resetFeatures }
  from "../../src/feature-switch/mirror";
import { openJoinerPack, standardTemplate }
  from "../../src/preboarding/joiner";
import { linkLive, newPack, type PrePack }
  from "../../src/preboarding/model";
import { PreboardingView } from "../../src/preboarding/View";
import { PRE_INITIAL, reducePre, seesPreboarding }
  from "../../src/preboarding/state";
import { demoHash } from "../../src/preboarding/token";
import { WORDS } from "../../src/preboarding/words";
import { source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

/**
 * Refusals by URL for pre-boarding. Each test is a route a person can type
 * or bookmark: the joiner's private link (switch off, unknown, expired,
 * stopped) and the HR board for each seat that must not open it. The
 * guards are named in each test so a removed guard fails its test.
 */

const TOKEN = "pre_0123456789abcdef0123456789abcdef";
const OTHER = "pre_fedcba9876543210fedcba9876543210";
const START = "2027-01-04";
const LIVE = "2999-12-31";
const EXPIRED = "2000-01-01";
const TODAY = "2026-12-01";
const JOINER = "join-001";
const JOIN = ["join", TOKEN];
const BOARD: AreaRoute = { section: "preboarding", rest: ["board"] };
const ON: FeatureOn = { ...FEATURE_OFF, preboarding: true };

interface Setup {
  role?: Role;
  switchOn?: boolean;
  expiresOn?: string;
  stopped?: boolean;
}

/** Signs in as `role`, starts one pack for TOKEN and sets the switch and
 * the stop as asked. Children mount only after the store is set. */
function Stage(p: Setup & { children: ReactNode }) {
  const { data, dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const on = data.people.asOf;
    resetFeatures();
    dispatch({ type: "sign-in", role: p.role ?? "hr", meId: null,
      seatGrants: [], readOnly: false } as never);
    if (p.switchOn === true) {
      dispatch({ type: "feature-switch", feature: "preboarding", on: true,
        by: "hr-1", role: "hr", at: on } as never);
    }
    dispatch({ type: "pre-start", joinerId: JOINER, by: "hr-1", on,
      startDate: START, expiresOn: p.expiresOn ?? LIVE,
      tokenHash: demoHash(TOKEN), template: standardTemplate() } as never);
    if (p.stopped === true) {
      dispatch({ type: "pre-revoke", id: "pp-1", by: "hr-1", on } as never);
    }
    setReady(true);
    // The store is set once, before the first paint of the children.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return h(Fragment, null, ready ? p.children : null);
}

function show(rest: string[], setup: Setup = {}) {
  const page = h(PreboardingView, { rest });
  const stage = h(Stage, { ...setup, children: page });
  const toast = h(ToastProvider, { children: stage });
  const demo = h(DemoProvider, { source, children: toast });
  return render(h(LocaleProvider, { children: demo }));
}

function pack(over: Partial<PrePack> = {}): PrePack {
  return { ...newPack({ id: "pp-1", joinerId: JOINER, startDate: START,
    expiresOn: START, tokenHash: demoHash(TOKEN),
    template: standardTemplate() }), ...over };
}

useFreshStory();
afterEach(() => cleanup());

describe("joiner link: refused by URL, one page for every refusal", () => {
  it("switch off: the link shows the refusal, not the joiner page", () => {
    show(JOIN, { switchOn: false });
    expect(screen.queryByText(WORDS.refusedTitle.en)).not.toBeNull();
    expect(screen.queryByText(WORDS.docsTitle.en)).toBeNull();
  });

  it("unknown token: the link shows the refusal", () => {
    show(["join", OTHER], { switchOn: true });
    expect(screen.queryByText(WORDS.refusedTitle.en)).not.toBeNull();
    expect(screen.queryByText(WORDS.docsTitle.en)).toBeNull();
  });

  it("expired link: the link shows the refusal", () => {
    show(JOIN, { switchOn: true, expiresOn: EXPIRED });
    expect(screen.queryByText(WORDS.refusedTitle.en)).not.toBeNull();
    expect(screen.queryByText(WORDS.docsTitle.en)).toBeNull();
  });

  it("stopped (revoked) link: the link shows the refusal", () => {
    show(JOIN, { switchOn: true, stopped: true });
    expect(screen.queryByText(WORDS.refusedTitle.en)).not.toBeNull();
    expect(screen.queryByText(WORDS.docsTitle.en)).toBeNull();
  });

  it("every refusal renders the same text, so nothing says which check", () => {
    const texts: string[] = [];
    const cases: [string[], Setup][] = [
      [JOIN, { switchOn: false }],
      [["join", OTHER], { switchOn: true }],
      [JOIN, { switchOn: true, expiresOn: EXPIRED }],
      [JOIN, { switchOn: true, stopped: true }],
    ];
    for (const [rest, setup] of cases) {
      const { container } = show(rest, setup);
      texts.push(container.textContent ?? "");
      cleanup();
    }
    expect(texts[0]).toContain(WORDS.refusedTitle.en);
    expect(new Set(texts).size).toBe(1);
  });

  it("control: a live link opens the joiner page", () => {
    show(JOIN, { switchOn: true });
    expect(screen.queryByText(WORDS.docsTitle.en)).not.toBeNull();
  });
});

describe("joiner link: the pure check (openJoinerPack)", () => {
  it("opens for a live link while the switch is on", () => {
    const got = openJoinerPack({ featureOn: ON, prePacks: [pack()] },
      TOKEN, TODAY);
    expect(got?.id).toBe("pp-1");
  });

  it("refuses while the switch is off (guard: preEnabled)", () => {
    expect(openJoinerPack({ featureOn: FEATURE_OFF, prePacks: [pack()] },
      TOKEN, TODAY)).toBeNull();
  });

  it("refuses an unknown token (guard: the hash match)", () => {
    expect(openJoinerPack({ featureOn: ON, prePacks: [pack()] },
      OTHER, TODAY)).toBeNull();
  });

  it("refuses an expired link (guard: isExpired in linkLive)", () => {
    const p = pack({ expiresOn: "2026-11-30" });
    expect(openJoinerPack({ featureOn: ON, prePacks: [p] }, TOKEN, TODAY))
      .toBeNull();
    expect(linkLive(p, TODAY)).toBe(false);
  });

  it("refuses a stopped link (guard: revoked in linkLive)", () => {
    const p = pack({ revoked: true });
    expect(openJoinerPack({ featureOn: ON, prePacks: [p] }, TOKEN, TODAY))
      .toBeNull();
    expect(linkLive(p, TODAY)).toBe(false);
  });
});

describe("joiner actions are refused on a dead link (reducer)", () => {
  const started = reducePre(PRE_INITIAL, { type: "pre-start",
    joinerId: JOINER, by: "hr-1", on: TODAY, startDate: START,
    expiresOn: START, tokenHash: demoHash(TOKEN),
    template: standardTemplate() });
  const id = "pp-1";

  it("a live link takes an upload (control)", () => {
    const s = reducePre(started, { type: "pre-upload", id, kind: "passport",
      fileName: "passport.pdf", on: TODAY });
    expect(s.prePacks[0]?.docs.passport.state).toBe("uploaded");
  });

  it("a stopped link takes no upload (guard: live in the reducer)", () => {
    const stopped = reducePre(started, { type: "pre-revoke", id, by: "hr-1",
      on: TODAY });
    const s = reducePre(stopped, { type: "pre-upload", id,
      kind: "passport", fileName: "passport.pdf", on: TODAY });
    expect(s).toBe(stopped);
  });

  it("an expired link takes no signature or reminder", () => {
    const late = "2027-02-01";
    const sign = reducePre(started, { type: "pre-sign", id,
      docId: "contract", on: late });
    expect(sign).toBe(started);
    const remind = reducePre(started, { type: "pre-remind", id, by: "hr-1",
      on: late, note: "x" });
    expect(remind).toBe(started);
  });
});

describe("HR board: refused by URL for every seat but HR and the GM", () => {
  it("the route guard lets only HR and the general manager open it", () => {
    for (const r of ["hr", "gm"] as const) {
      expect(mayOpen(r, BOARD), r).toBe(true);
    }
    for (const r of ["employee", "manager", "it"] as const) {
      expect(mayOpen(r, BOARD), r).toBe(false);
    }
  });

  it("the page refuses employee, manager and IT with the switch on", () => {
    for (const r of ["employee", "manager", "it"] as const) {
      show(["board"], { role: r, switchOn: true });
      expect(screen.queryByText(WORDS.startTitle.en), r).toBeNull();
      expect(screen.queryByText(WORDS.packsTitle.en), r).toBeNull();
      cleanup();
    }
  });

  it("HR and the general manager see the board", () => {
    for (const r of ["hr", "gm"] as const) {
      show(["board"], { role: r, switchOn: true });
      expect(screen.queryByText(WORDS.startTitle.en), r).not.toBeNull();
      cleanup();
    }
  });

  it("HR with the switch off gets the standard not-on page, no board", () => {
    show(["board"], { role: "hr", switchOn: false });
    expect(screen.queryByText(WORDS.startTitle.en)).toBeNull();
    expect(screen.queryByText(WORDS.refusedTitle.en)).toBeNull();
  });

  it("the seat rule is one function over HR and the GM", () => {
    expect(seesPreboarding("hr")).toBe(true);
    expect(seesPreboarding("gm")).toBe(true);
    for (const r of ["employee", "manager", "it"] as const) {
      expect(seesPreboarding(r), r).toBe(false);
    }
  });
});
