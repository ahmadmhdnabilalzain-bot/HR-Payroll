import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { FEATURE_OFF, mirrorFeatures, resetFeatures }
  from "../../src/feature-switch/mirror";
import { noticesOn } from "../../src/notify/gate";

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
