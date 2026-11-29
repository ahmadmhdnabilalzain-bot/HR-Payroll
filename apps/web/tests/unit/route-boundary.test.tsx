import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { en } from "../../src/i18n/en";
import { ar } from "../../src/i18n/ar";
import { RouteBoundary } from "../../src/shell/RouteBoundary";

function Boom(): never {
  throw new Error("Cannot read properties of undefined (reading 'title')");
}

const shell = (key: string, boom: boolean) => (
  <LocaleProvider>
    <header>Top bar</header>
    <RouteBoundary resetKey={key}>
      {boom ? <Boom /> : <h1>Fine page</h1>}
    </RouteBoundary>
  </LocaleProvider>
);

describe("a page that throws shows a panel, not a blank page", () => {
  afterEach(cleanup);

  it("shows the title, a Reload button and a way Home; the shell stays",
    () => {
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      render(shell("#/doc", true));
      expect(screen.getByRole("alert")).toBeTruthy();
      expect(screen.getByRole("heading", { level: 1 }).textContent)
        .toBe(en.shell.crashTitle);
      expect(screen.getByRole("button", { name: "Reload" })).toBeTruthy();
      expect(screen.getByRole("link", { name: "Back to Home" })
        .getAttribute("href")).toBe("#/home");
      expect(screen.getByText("Top bar")).toBeTruthy();
      // Logged once, with the route, so it can be found.
      expect(log.mock.calls.some((c) => String(c[0])
        .includes("Page error at #/doc"))).toBe(true);
      log.mockRestore();
    });

  it("moving to another route clears it", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { rerender } = render(shell("#/doc", true));
    expect(screen.queryByRole("alert")).not.toBeNull();
    rerender(shell("#/people", false));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("heading", { name: "Fine page" })).toBeTruthy();
    log.mockRestore();
  });

  it("has the words in Arabic too", () => {
    for (const k of ["crashTitle", "crashHelp", "crashReload"] as const) {
      expect(ar.shell[k].length).toBeGreaterThan(0);
      expect(ar.shell[k]).not.toBe(en.shell[k]);
    }
  });
});
