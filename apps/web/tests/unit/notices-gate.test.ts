import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { FEATURE_OFF, mirrorFeatures, resetFeatures }
  from "../../src/feature-switch/mirror";
import { noticesOn, noticesPageOpen } from "../../src/notify/gate";

/** Source of a notify/email file (vitest runs from apps/web). */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), "src/notify/email", rel), "utf8");

describe("notices switch", () => {
  afterEach(() => resetFeatures());

  it("is off by default", () => {
    resetFeatures();
    expect(FEATURE_OFF.notices).toBe(false);
    expect(noticesOn()).toBe(false);
  });

  it("is on when the switch is flipped", () => {
    mirrorFeatures({ ...FEATURE_OFF, notices: true });
    expect(noticesOn()).toBe(true);
  });
});

describe("Demo mailbox refused by URL while the switch is off", () => {
  it("refuses the mailbox page", () => {
    expect(noticesPageOpen("mailbox", false)).toBe(false);
  });

  it("opens the mailbox page when the switch is on", () => {
    expect(noticesPageOpen("mailbox", true)).toBe(true);
  });

  it("the view checks the gate before it draws any page", () => {
    const v = src("View.tsx");
    expect(v).toMatch(/if \(!noticesPageOpen\(page, noticesOn\(\)\)\)/);
  });
});

describe("existing pages stay live while the switch is off", () => {
  it("settings and My notifications are not gated", () => {
    expect(noticesPageOpen("settings", false)).toBe(true);
    expect(noticesPageOpen("mine", false)).toBe(true);
  });
});

describe("matrix, digest and chat blocks are gated", () => {
  it("My notifications wraps the matrix and digest blocks", () => {
    const m = src("MyEmail.tsx");
    expect(m.match(/\{notices && \(/g)).toHaveLength(2);
    expect(m).toMatch(/noticesDemo\.matrixTitle/);
    expect(m).toMatch(/noticesDemo\.digestTitle/);
  });

  it("Settings wraps the chat and digest channel block", () => {
    const s = src("SetupEmail.tsx");
    expect(s.match(/\{notices && \(/g)).toHaveLength(1);
    expect(s).toMatch(/noticesDemo\.channelsTitle/);
  });
});
