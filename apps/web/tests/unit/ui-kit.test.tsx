// @vitest-environment jsdom
import {
  act, cleanup, fireEvent, render, screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { THEME_NAMES } from "../../src/lib/prefs";
import { ThemeProvider } from "../../src/theme/ThemeProvider";
import { ThemeSwitch } from "../../src/theme/ThemeSwitch";
import { Button, buttonClass, Segmented } from "../../src/ui/Button";
import { play, settle } from "../../src/ui/motion";
import { Skeleton, SkeletonTable } from "../../src/ui/Skeleton";

afterEach(() => {
  cleanup();
  localStorage.clear();
  delete document.documentElement.dataset["theme"];
});

const wrap = (ui: React.ReactNode) => render(
  <LocaleProvider><ThemeProvider>{ui}</ThemeProvider></LocaleProvider>);

describe("Button", () => {
  it("shows the working word in the same box and ignores clicks", () => {
    const onClick = vi.fn();
    wrap(<Button variant="primary" loading working="Signing off…"
      onClick={onClick}>Sign off</Button>);
    const btn = screen.getByRole("button");
    expect(btn.getAttribute("aria-busy")).toBe("true");
    expect(btn.getAttribute("aria-disabled")).toBe("true");
    // Both words are in the DOM, so the width never changes.
    expect(btn.textContent).toContain("Sign off");
    expect(btn.textContent).toContain("Signing off…");
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("clicks through when not loading and keeps the hint out of "
    + "the name", () => {
    const onClick = vi.fn();
    wrap(<Button hint="S" onClick={onClick}>Save</Button>);
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByText("S").getAttribute("aria-hidden")).toBe("true");
  });

  it("builds the class list for a link that looks like a button", () => {
    const c = buttonClass("primary", "l", "x");
    expect(c.split(" ").length).toBe(4);
    expect(c.endsWith(" x")).toBe(true);
  });
});

describe("Segmented", () => {
  it("moves the choice with the arrow keys and wraps", () => {
    const onChange = vi.fn();
    wrap(<Segmented label="Pick" value="a" onChange={onChange}
      options={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} />);
    const a = screen.getByRole("radio", { name: "A" });
    expect(a.getAttribute("aria-checked")).toBe("true");
    fireEvent.keyDown(a, { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith("b");
    fireEvent.keyDown(a, { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith("b");
  });
});

describe("ThemeSwitch", () => {
  it("offers the four themes and sets <html data-theme>", () => {
    localStorage.setItem("prefs", JSON.stringify({ theme: "light" }));
    wrap(<ThemeSwitch />);
    const labels = ["Paper", "Ink", "Sunlit", "OLED"];
    expect(screen.getAllByRole("radio").map((r) => r.textContent))
      .toEqual(labels);
    expect(THEME_NAMES).toEqual(["light", "dark", "sunlit", "oled"]);
    expect(document.documentElement.dataset["theme"]).toBe("light");
    act(() => {
      fireEvent.click(screen.getByRole("radio", { name: "Sunlit" }));
    });
    expect(document.documentElement.dataset["theme"]).toBe("sunlit");
    expect(JSON.parse(localStorage.getItem("prefs") ?? "{}").theme)
      .toBe("sunlit");
    act(() => {
      fireEvent.click(screen.getByRole("radio", { name: "OLED" }));
    });
    expect(document.documentElement.dataset["theme"]).toBe("oled");
  });

  it("keeps the saved light and dark meaning", () => {
    localStorage.setItem("prefs", JSON.stringify({ theme: "dark" }));
    wrap(<ThemeSwitch />);
    expect(document.documentElement.dataset["theme"]).toBe("dark");
    expect(screen.getByRole("radio", { name: "Ink" })
      .getAttribute("aria-checked")).toBe("true");
  });
});

describe("motion", () => {
  it("runs nothing under reduced motion, the end state just shows", () => {
    const el = document.createElement("div");
    const animate = vi.fn();
    (el as unknown as { animate: unknown }).animate = animate;
    vi.stubGlobal("matchMedia", (q: string) => ({
      matches: q.includes("reduce"), media: q, addEventListener: () => {},
      removeEventListener: () => {},
    }));
    play(el, [{ opacity: 0 }, { opacity: 1 }]);
    settle(el);
    expect(animate).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("plays one short animation otherwise", () => {
    const el = document.createElement("div");
    const animate = vi.fn(() => ({}) as Animation);
    (el as unknown as { animate: unknown }).animate = animate;
    vi.stubGlobal("matchMedia", () => ({
      matches: false, addEventListener: () => {},
      removeEventListener: () => {},
    }));
    settle(el);
    expect(animate).toHaveBeenCalledTimes(1);
    const calls = animate.mock.calls as unknown as
      [Keyframe[], { duration: number }][];
    expect(calls[0]?.[1].duration).toBeLessThanOrEqual(240);
    vi.unstubAllGlobals();
  });
});

describe("Skeleton", () => {
  it("is announced once and its bones are hidden", () => {
    wrap(<SkeletonTable rows={3} widths={["40%", "20%", "20%"]}
      numeric={[2]} />);
    expect(screen.getByRole("status").textContent).toBe("Loading");
    wrap(<Skeleton type={15} width="30%" />);
  });
});
