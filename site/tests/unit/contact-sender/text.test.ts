import { describe, expect, it } from "vitest";
import { escapeHtml, oneLine, multiLine } from "../../../workers/contact-sender/src/text";

describe("oneLine", () => {
  it("removes carriage returns and line feeds so a value cannot start a header", () => {
    const value = "Sara\r\nBcc: someone@example.test";
    expect(oneLine(value, 200)).toBe("SaraBcc: someone@example.test");
    expect(oneLine(value, 200)).not.toMatch(/[\r\n]/);
  });

  it("removes other control characters and bidi overrides", () => {
    const value = "A\u0000B\u0007C\u202EDEF\u2028G";
    expect(oneLine(value, 200)).toBe("ABCDEFG");
  });

  it("caps the length by code point, not by splitting a character", () => {
    const value = "\u{1F600}".repeat(5);
    expect(oneLine(value, 3)).toBe("\u{1F600}".repeat(3));
  });
});

describe("multiLine", () => {
  it("keeps line breaks and removes other control characters", () => {
    expect(multiLine("one\r\ntwo\u0000\nthree", 200)).toBe(
      "one\r\ntwo\nthree",
    );
  });
});

describe("escapeHtml", () => {
  it("escapes every character that can open markup or an attribute", () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;",
    );
  });
});
