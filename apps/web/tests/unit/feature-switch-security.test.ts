import type { SupportScope, SupportSeat } from "@payroll/contract";
import { afterEach, describe, expect, it } from "vitest";
import {
  FEATURE_IDS,
  FEATURE_OFF,
  featureAreaOn,
  featureOfArea,
  mirrorFeatures,
  resetFeatures,
  type FeatureId,
} from "../../src/feature-switch/mirror";
import { FEATURE } from "../../src/feature-switch/words";
import { ALL_AREAS } from "../../src/nav/areas";
import { isReachable, mayOpen } from "../../src/nav/registry";
import type { Viewer } from "../../src/nav/seats";
import type { AreaRoute } from "../../src/nav/types";

/**
 * The four security features: each has one Feature switches setting
 * (default off), and that setting alone decides its page, its navigation
 * entry, its URL and, for support, every support seat.
 */
afterEach(() => resetFeatures());

interface Security {
  feature: FeatureId;
  area: string;
  route: AreaRoute;
  /** Roles the area names (the page is for these, once switched on). */
  roles: string[];
}

const SECURITY: Security[] = [
  { feature: "ip-allow-list", area: "setup.security-ip",
    route: { section: "setup", rest: ["security", "ip"] }, roles: ["hr"] },
  { feature: "sign-in-code", area: "setup.security-sign-in-code",
    route: { section: "setup", rest: ["security", "sign-in-code"] },
    roles: ["hr", "gm"] },
  { feature: "support-access", area: "setup.security-support",
    route: { section: "setup", rest: ["security", "support"] },
    roles: ["hr", "it"] },
  { feature: "uae-pass", area: "setup.security-uae-pass",
    route: { section: "setup", rest: ["security", "uae-pass"] },
    roles: ["hr", "gm"] },
];

const area = (id: string) => {
  const a = ALL_AREAS.find((x) => x.id === id);
  if (a === undefined) throw new Error(`no area ${id}`);
  return a;
};

const only = (feature: FeatureId) => ({ ...FEATURE_OFF, [feature]: true });

describe("security feature switches: the mirror", () => {
  it("lists the four new features, all off by default", () => {
    for (const s of SECURITY) {
      expect(FEATURE_IDS, s.feature).toContain(s.feature);
      expect(FEATURE_OFF[s.feature], s.feature).toBe(false);
    }
  });

  it("maps each security area to its own feature", () => {
    // Removing a mirror entry makes this fail for that area.
    for (const s of SECURITY) {
      expect(featureOfArea(s.area), s.area).toBe(s.feature);
    }
  });

  it("keeps the earlier features mapped to their areas", () => {
    expect(featureOfArea("time.projects")).toBe("projects");
    expect(featureOfArea("pay.forecast")).toBe("forecast");
    expect(featureOfArea("setup.demo-connectors")).toBe("demo-connectors");
  });

  it("hides each security area while its switch is off", () => {
    for (const s of SECURITY) {
      expect(featureAreaOn(s.area), s.area).toBe(false);
    }
  });

  it("shows only the area of a switched-on feature", () => {
    for (const s of SECURITY) {
      mirrorFeatures(only(s.feature));
      expect(featureAreaOn(s.area), s.area).toBe(true);
      for (const other of SECURITY.filter((x) => x !== s)) {
        expect(featureAreaOn(other.area), other.area).toBe(false);
      }
    }
  });
});

describe("security feature switches: navigation and URL", () => {
  it("with each switch off, its page is not reachable", () => {
    for (const s of SECURITY) {
      for (const role of s.roles) {
        expect(isReachable(area(s.area), role as never),
          `${s.area} for ${role}`).toBe(false);
      }
    }
  });

  it("with each switch on, its page is reachable by its roles", () => {
    for (const s of SECURITY) {
      mirrorFeatures(only(s.feature));
      for (const role of s.roles) {
        expect(isReachable(area(s.area), role as never),
          `${s.area} for ${role}`).toBe(true);
      }
    }
  });

  it("refuses a switched-off page by URL, for every role that names it",
    () => {
      for (const s of SECURITY) {
        for (const role of s.roles) {
          expect(mayOpen(role as never, s.route),
            `${s.feature} ${role}`).toBe(false);
        }
      }
    });

  it("opens the page by URL once its switch is on", () => {
    for (const s of SECURITY) {
      mirrorFeatures(only(s.feature));
      expect(mayOpen("hr", s.route), s.feature).toBe(true);
    }
  });

  it("leaves the Feature switches page itself open to HR", () => {
    expect(mayOpen("hr", { section: "feature-switches" } as AreaRoute))
      .toBe(true);
  });
});

describe("security feature switches: support seats", () => {
  const NOW = Date.parse("2026-12-01T09:00:00Z");
  const DAY = 24 * 60 * 60 * 1000;
  const ALL: SupportScope[] = ["reports-read", "helpdesk-read", "setup-read"];
  const seat: SupportSeat = { id: "sup-1", scopes: ALL, fromMs: NOW - DAY,
    toMs: NOW + DAY, grantedBy: "hr", supportName: "Demo Support",
    supportEmail: "support.demo@example.com", revokedAt: null,
    status: "active" };
  const viewer: Viewer = { role: "hr", grants: [],
    support: { seatId: "sup-1", seats: [seat], now: NOW } };
  const mapped: AreaRoute = { section: "helpdesk", rest: ["tickets"] };

  it("opens nothing for a support seat while the support switch is off",
    () => {
      expect(mayOpen(viewer, mapped)).toBe(false);
      expect(mayOpen(viewer, { section: "reports", rest: ["audit"] }))
        .toBe(false);
    });

  it("opens the mapped route for a support seat once the switch is on",
    () => {
      mirrorFeatures(only("support-access"));
      expect(mayOpen(viewer, mapped)).toBe(true);
    });

  it("keeps pay refused for a support seat, switch on or off", () => {
    mirrorFeatures(only("support-access"));
    expect(mayOpen(viewer, { section: "pay-run", rest: [] })).toBe(false);
  });
});

describe("security feature switches: words", () => {
  it("has a title, a line and keywords in English and Arabic", () => {
    for (const s of SECURITY) {
      const f = FEATURE[s.feature];
      for (const pair of [f.title, f.what, f.keywords]) {
        expect(pair.en.trim(), s.feature).not.toBe("");
        expect(pair.ar.trim(), s.feature).not.toBe("");
      }
    }
  });

  it("uses none of the banned words", () => {
    const all = Object.values(FEATURE).flatMap((f) => [f.title, f.what,
      f.keywords]).flatMap((p) => [p.en, p.ar]).join(" ").toLowerCase();
    expect(all).not.toContain("approved");
    expect(all).not.toContain("approval");
  });
});
