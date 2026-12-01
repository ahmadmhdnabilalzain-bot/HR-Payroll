import { describe, expect, it } from "vitest";
import { isPrivateLink } from "../../src/b3/links";

const TOKEN = "pre_0123456789abcdef0123456789abcdef";

describe("private link routes", () => {
  it("opens a joiner link only with a well-formed token", () => {
    expect(isPrivateLink("preboarding", ["join", TOKEN])).toBe(true);
    expect(isPrivateLink("preboarding", ["join"])).toBe(false);
    expect(isPrivateLink("preboarding", ["join", "x"])).toBe(false);
    expect(isPrivateLink("preboarding", ["board"])).toBe(false);
  });

  it("opens a candidate link only with a well-formed token", () => {
    expect(isPrivateLink("candidate", [TOKEN])).toBe(true);
    expect(isPrivateLink("candidate", [])).toBe(false);
    expect(isPrivateLink("candidate", ["../admin"])).toBe(false);
  });

  it("never treats other sections as private", () => {
    expect(isPrivateLink("people", [TOKEN])).toBe(false);
  });
});
