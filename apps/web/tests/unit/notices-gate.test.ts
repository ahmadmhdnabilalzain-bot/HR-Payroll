import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { FEATURE_OFF, mirrorFeatures, resetFeatures }
  from "../../src/feature-switch/mirror";
import { digestHidden, noticesOn } from "../../src/notify/gate";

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

describe("mailbox row set", () => {
  // The pre-branch rule: delivered mail, HR and GM see all, others own.
  const pre = (log: { state: string; employeeId: string; reason: string }[],
    all: boolean,
    me: string) => log.filter((e) => e.state === "delivered" &&
      (all || e.employeeId === me));
  const log = [
    { state: "delivered", employeeId: "e1", reason: "" },
    { state: "delivered", employeeId: "e2", reason: "in-digest" },
    { state: "delivered", employeeId: "e1", reason: "in-digest" },
    { state: "queued", employeeId: "e1", reason: "digest" },
  ];
  const shown = (on: boolean, all: boolean, me: string) =>
    pre(log, all, me).filter((e) => !digestHidden(e.reason, on));

  it("with the switch off, the rows equal the pre-branch rule", () => {
    expect(shown(false, false, "e1")).toEqual(pre(log, false, "e1"));
    expect(shown(false, true, "e1")).toEqual(pre(log, true, "e1"));
  });

  it("with the switch on, digest rows are hidden", () => {
    expect(shown(true, true, "e1")).toEqual([log[0]]);
  });

  it("digestHidden is false with the switch off", () => {
    expect(digestHidden("in-digest", false)).toBe(false);
    expect(digestHidden("in-digest", true)).toBe(true);
  });
});
