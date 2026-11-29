import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  encodeStory,
  loadStory,
  markLoadCrashed,
  markLoadOk,
  restartPersistence,
  saveStory,
  STORY_PREFIX,
  storyKey,
} from "../../src/demo/persist";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { showBootFailure } from "../../src/shell/bootFailure";
import { LoadOk, RootBoundary } from "../../src/shell/RootBoundary";

/**
 * The kept story is the company's own, and a story that crashed the
 * last load is not replayed (LEDGER 24bv). Tabs: one tab, two addresses.
 */
const start = (): DemoState => ({ ...INITIAL });
const told = (): DemoState => reduce(start(), { type: "iban",
  employeeId: "emp-005", value: "AE070331234567890123456" });
const at = (search: string): void => history.replaceState(null, "",
  `/${search}`);

beforeEach(() => {
  sessionStorage.clear();
  restartPersistence();
  at("");
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("one company's story is never another's", () => {
  it("each company has its own key", () => {
    at("?tenant=najma");
    const najma = storyKey(start());
    at("?tenant=mirsal");
    const mirsal = storyKey(start());
    at("");
    const home = storyKey(start());
    expect(new Set([najma, mirsal, home]).size).toBe(3);
    expect(najma).toContain(":najma:");
    expect(home.startsWith(STORY_PREFIX)).toBe(true);
  });

  it("switching ?tenant= in the tab loads a clean story, not the last", () => {
    saveStory(told(), start());
    expect(Object.keys(loadStory(start()).ibans)).toEqual(["emp-005"]);
    restartPersistence();
    at("?tenant=najma");
    expect(loadStory(start()).ibans).toEqual({});
    // Back again: the first company's story is still there.
    restartPersistence();
    at("");
    expect(Object.keys(loadStory(start()).ibans)).toEqual(["emp-005"]);
  });

  it("saving one company's story leaves another's in place", () => {
    saveStory(told(), start());
    restartPersistence();
    at("?tenant=najma");
    saveStory(reduce(start(), { type: "iban", employeeId: "emp-006",
      value: "AE070331234567890123456" }), start());
    restartPersistence();
    at("");
    expect(Object.keys(loadStory(start()).ibans)).toEqual(["emp-005"]);
  });

  it("a company id that starts like another's does not read its story", () => {
    // "mirsal" and "mirsal-2" share their first letters: the key's
    // separator is one a company id cannot hold.
    const a = (id: string): string => {
      at(`?tenant=${id}`);
      return storyKey(start());
    };
    const k1 = a("mirsal");
    expect(a("najma").startsWith(k1.slice(0, k1.indexOf("v")))).toBe(false);
    expect(k1.split(":").length).toBe(3);
  });
});

describe("a story that crashed the last load is not replayed", () => {
  it("a load that never drew a page drops the story on the next load", () => {
    saveStory(told(), start());
    // The page that loaded it never reached "drawn": its stamp stays.
    const first = loadStory(start());
    expect(Object.keys(first.ibans)).toEqual(["emp-005"]);
    // A reload is a new page: the old page's stamp is not this page's.
    const key = Object.keys(sessionStorage).find((k) =>
      k.startsWith("mubinflow-demo-load"))!;
    sessionStorage.setItem(key, "an earlier page");
    restartPersistence();
    expect(loadStory(start()).ibans).toEqual({});
  });

  it("a page that drew keeps its story for the next load", () => {
    saveStory(told(), start());
    loadStory(start());
    markLoadOk();
    restartPersistence();
    expect(Object.keys(loadStory(start()).ibans)).toEqual(["emp-005"]);
  });

  it("a crash caught by the root boundary drops it, even after a draw", () => {
    saveStory(told(), start());
    loadStory(start());
    markLoadOk();
    markLoadCrashed();
    restartPersistence();
    expect(loadStory(start()).ibans).toEqual({});
    // And the load after that is clean and keeps what is saved.
    saveStory(told(), start());
    markLoadOk();
    expect(Object.keys(loadStory(start()).ibans)).toEqual(["emp-005"]);
  });

  it("the marker is per company: a crash in one leaves the other's", () => {
    saveStory(told(), start());
    loadStory(start());
    markLoadOk();
    restartPersistence();
    at("?tenant=najma");
    markLoadCrashed();
    restartPersistence();
    at("");
    expect(Object.keys(loadStory(start()).ibans)).toEqual(["emp-005"]);
  });

  it("the story encoding is untouched by the marker", () => {
    expect(JSON.parse(encodeStory(told()))).not.toHaveProperty(
      "mubinflow-demo-load");
  });
});

function Boom(): never {
  throw new Error("The shell threw");
}

describe("an error above the route boundary is a panel, not a blank page", () => {
  it("shows the panel with Reset the demo story, and notes the crash", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    saveStory(told(), start());
    render(
      <LocaleProvider>
        <RootBoundary><Boom /><LoadOk /></RootBoundary>
      </LocaleProvider>);
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reload" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reset the demo story" }))
      .toBeTruthy();
    // The crash is noted: the next load starts clean.
    restartPersistence();
    expect(loadStory(start()).ibans).toEqual({});
    log.mockRestore();
  });

  it("a page that drew clears its marker through LoadOk", () => {
    saveStory(told(), start());
    loadStory(start());
    render(
      <LocaleProvider>
        <RootBoundary><p>fine</p><LoadOk /></RootBoundary>
      </LocaleProvider>);
    restartPersistence();
    expect(Object.keys(loadStory(start()).ibans)).toEqual(["emp-005"]);
  });

  it("a start that failed shows the static message and notes the crash", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const box = document.createElement("div");
    box.id = "boot-fallback";
    document.body.append(box);
    saveStory(told(), start());
    loadStory(start());
    showBootFailure(new Error("chunk failed"));
    expect(document.getElementById("boot-fallback")
      ?.hasAttribute("data-show")).toBe(true);
    restartPersistence();
    expect(loadStory(start()).ibans).toEqual({});
    document.getElementById("boot-fallback")?.remove();
    log.mockRestore();
  });
});
