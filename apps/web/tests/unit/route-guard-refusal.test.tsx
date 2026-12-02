import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import type { Role } from "../../src/demo/state";
import { FEATURE_OFF, mirrorFeatures, resetFeatures }
  from "../../src/feature-switch/mirror";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { refusalOf } from "../../src/views";
import { mayOpen } from "../../src/nav/registry";
import type { AreaRoute } from "../../src/nav/types";
import { findMoney } from "../../src/ui/moneyScan";

// The shared head reads the demo's route and seat; this harness has
// neither, so it stands in with the same title (as the helpdesk test).
vi.mock("../../src/ui/templates/PageHead", () => ({
  PageHead: (p: { title: string; actions?: ReactNode }) => (
    <header data-d="head"><h1>{p.title}</h1>{p.actions}</header>),
}));

const at = (hash: string): AreaRoute => {
  const [section, ...rest] = hash.split("/");
  return { section: section as AreaRoute["section"], rest };
};

/** Every bank-channel path the IT seat must be refused by URL. */
const BANK_PATHS = ["bankchan", "bankchan/supplier",
  "bankchan/supplier/batch-s2", "bankchan/layouts", "bankchan/status"];
/** The seats the bank channel is for (its own role rule, before). */
const BANK_SEATS: Role[] = ["hr", "gm"];

/** Pay to several accounts: its bare and deeper routes. */
const SPLIT_PATHS = ["acct-split", "acct-split/xyz", "acct-split-me",
  "acct-split-me/xyz"];

const withBankDirect = (on: boolean): void => {
  mirrorFeatures({ ...FEATURE_OFF, "bank-direct": on });
};

afterEach(() => {
  resetFeatures();
  cleanup();
});

describe("the IT seat is refused by URL on the bank channel", () => {
  for (const on of [false, true]) {
    const label = on ? "with bank-direct on" : "with every switch at default";
    it(`refuses IT on every bank-channel path, ${label}`, () => {
      withBankDirect(on);
      for (const p of BANK_PATHS) {
        expect([p, mayOpen("it", at(p))]).toEqual([p, false]);
      }
    });
    it(`still opens the bank channel for HR and GM, ${label}`, () => {
      withBankDirect(on);
      for (const r of BANK_SEATS) {
        expect([r, mayOpen(r, at("bankchan/supplier/batch-s2"))])
          .toEqual([r, true]);
        expect([r, mayOpen(r, at("bankchan"))]).toEqual([r, true]);
      }
    });
  }

  it("shows the standard seat refusal on the bank channel, with no pay",
    () => {
      const Refusal = refusalOf("bankchan");
      expect(Refusal).toBeDefined();
      const { container } = render(<LocaleProvider>
        {Refusal !== undefined && <Refusal rest={["supplier", "batch-s2"]} />}
      </LocaleProvider>);
      expect(screen.getByRole("heading", { level: 1,
        name: /^This page is (for HR|outside your view)$/ })).toBeTruthy();
      expect(findMoney(container.textContent ?? "")).toEqual([]);
      expect(container.textContent ?? "").not.toContain("PB-0002");
    });
});

describe("the IT seat is refused by URL on the pay-to-several-accounts pages",
  () => {
    it("refuses IT on every acct-split path, with switches at default", () => {
      resetFeatures();
      for (const p of SPLIT_PATHS) {
        expect([p, mayOpen("it", at(p))]).toEqual([p, false]);
      }
    });
    it("still opens the split pages for HR and the staff who ask", () => {
      resetFeatures();
      expect(mayOpen("hr", at("acct-split"))).toBe(true);
      expect(mayOpen("gm", at("acct-split/xyz"))).toBe(true);
      expect(mayOpen("employee", at("acct-split-me"))).toBe(true);
    });
  });
