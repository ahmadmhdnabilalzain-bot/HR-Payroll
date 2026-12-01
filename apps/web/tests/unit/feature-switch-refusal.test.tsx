import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import type { Role } from "../../src/demo/state";
import { resetFeatures } from "../../src/feature-switch/mirror";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { mayOpen } from "../../src/nav/registry";
import type { AreaRoute } from "../../src/nav/types";
import { refusalOf } from "../../src/views";

// The shared head reads the demo's route and seat; this harness has
// neither, so it stands in with the same title (as route-guard-refusal).
vi.mock("../../src/ui/templates/PageHead", () => ({
  PageHead: (p: { title: string; actions?: ReactNode }) => (
    <header data-d="head"><h1>{p.title}</h1>{p.actions}</header>),
}));

const at = (hash: string): AreaRoute => {
  const [section, ...rest] = hash.split("/");
  return { section: section as AreaRoute["section"], rest };
};

/** The Feature switches page and its sub-paths. */
const SWITCH_PATHS = ["feature-switches", "feature-switches/x",
  "feature-switches/x/y"];
/** Every seat that is neither HR nor the General manager. */
const REFUSED_SEATS: Role[] = ["it", "employee", "manager"];
const SENTENCE = "You cannot open this page.";

afterEach(() => {
  resetFeatures();
  cleanup();
});

describe("the Feature switches page is refused to every other seat", () => {
  for (const seat of REFUSED_SEATS) {
    it(`refuses ${seat} on the page and its sub-paths by URL`, () => {
      for (const p of SWITCH_PATHS) {
        expect([seat, p, mayOpen(seat, at(p))])
          .toEqual([seat, p, false]);
      }
    });

    it(`shows ${seat} the module's own refusal sentence, not the page`,
      () => {
        const Refusal = refusalOf("feature-switches");
        expect(Refusal).toBeDefined();
        const { container } = render(<LocaleProvider>
          {Refusal !== undefined && <Refusal rest={[]} />}
        </LocaleProvider>);
        expect(screen.getByText(SENTENCE)).toBeTruthy();
        expect(container.querySelectorAll("[data-feature]").length)
          .toBe(0);
        expect(container.querySelectorAll("button").length).toBe(0);
      });
  }

  it("still opens the page for HR and the General manager", () => {
    for (const seat of ["hr", "gm"] as const) {
      for (const p of SWITCH_PATHS) {
        expect([seat, p, mayOpen(seat, at(p))]).toEqual([seat, p, true]);
      }
    }
  });
});
