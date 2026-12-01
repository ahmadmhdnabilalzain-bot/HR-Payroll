import { describe, expect, it } from "vitest";
import type { Role } from "../../src/demo/state";
import { mayOpen } from "../../src/nav/registry";
import type { AreaRoute } from "../../src/nav/types";

/**
 * Seat refusal by URL for the three B8 features. The one route guard is
 * `mayOpen` (App.tsx): a deep link the seat may not open never renders
 * its view, whatever the navigation shows. Each row below is one page
 * and the seats that may not open it. If the guard is removed or
 * loosened, these tests fail.
 */
const route = (section: AreaRoute["section"], ...rest: string[]): AreaRoute =>
  ({ section, rest });

const HR_GM: Role[] = ["hr", "gm"];
const STAFF: Role[] = ["employee", "manager"];

/** Each B8 page, the seats that open it, and the seats refused by URL. */
const PAGES: { name: string; url: AreaRoute; open: Role[];
  refused: Role[] }[] = [
  { name: "directory sync setup", url: route("directory-sync", "setup"),
    open: ["hr", "gm", "it"], refused: STAFF },
  { name: "directory sync run", url: route("directory-sync", "run"),
    open: ["hr", "gm", "it"], refused: STAFF },
  { name: "directory sync log", url: route("directory-sync", "log"),
    open: ["hr", "gm", "it"], refused: STAFF },
  { name: "chat notices setup", url: route("notice-channels", "setup"),
    open: HR_GM, refused: ["it", ...STAFF] },
  { name: "chat notices log", url: route("notice-channels", "log"),
    open: HR_GM, refused: ["it", ...STAFF] },
  { name: "signature providers setup",
    url: route("esign-provider", "setup"), open: HR_GM,
    refused: ["it", ...STAFF] },
  { name: "signature send", url: route("esign-provider", "send"),
    open: HR_GM, refused: ["it", ...STAFF] },
  { name: "signature status", url: route("esign-provider", "status"),
    open: HR_GM, refused: ["it", ...STAFF] },
];

describe("B8 seat refusal by URL: each page answers per seat", () => {
  for (const p of PAGES) {
    it(`${p.name}: opened by ${p.open.join(", ")}`, () => {
      for (const r of p.open) {
        expect([r, mayOpen(r, p.url)]).toEqual([r, true]);
      }
    });

    it(`${p.name}: refused by URL for ${p.refused.join(", ")}`, () => {
      for (const r of p.refused) {
        expect([r, mayOpen(r, p.url)]).toEqual([r, false]);
      }
    });
  }
});

describe("B8 seat refusal by URL: the person's own notices page", () => {
  it("is open to every seat (it is the person's own opt-in)", () => {
    const own = route("notice-channels");
    for (const r of ["hr", "gm", "it", "manager", "employee"] as Role[]) {
      expect([r, mayOpen(r, own)]).toEqual([r, true]);
    }
  });
});
