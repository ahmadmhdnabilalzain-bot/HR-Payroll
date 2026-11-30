import { describe, expect, it } from "vitest";
import {
  cleanValue,
  directionOf,
  fieldsIn,
  FSI,
  fromLegacy,
  paragraphsOf,
  PDI,
  render,
} from "../../src/mailmerge/engine";

const V = { name: "Amal Hassan", job_title: "Analyst", empty: "",
  blank: "   ", nothing: null };

describe("merge engine: filling", () => {
  it("fills fields, with or without spaces and in any case", () => {
    const r = render("Hi {{name}}, {{ job_title }} / {{NAME}}", V);
    expect(r.text).toBe("Hi Amal Hassan, Analyst / Amal Hassan");
    expect(r.ok).toBe(true);
  });

  it("repeats a field and lists it once", () => {
    const r = render("{{name}} and {{name}} and {{job_title}}", V);
    expect(r.text).toBe("Amal Hassan and Amal Hassan and Analyst");
    expect(r.used).toEqual(["name", "job_title"]);
    expect(fieldsIn("{{name}} {{name}}")).toEqual([
      { key: "name", count: 2, valid: true }]);
  });

  it("marks a missing field and lists it, never blank", () => {
    const r = render("Dear {{manager}}, {{empty}}{{blank}}{{nothing}}", V);
    expect(r.ok).toBe(false);
    expect(r.missing).toEqual(["manager", "empty", "blank", "nothing"]);
    expect(r.text).toContain("⟦manager⟧");
    expect(r.parts.filter((p) => p.kind === "missing")).toHaveLength(4);
  });

  it("marks a field that is not on the allowed list as unknown", () => {
    const r = render("{{name}} {{salary}}", V, { known: ["name"] });
    expect(r.unknown).toEqual(["salary"]);
    expect(r.text).toBe("Amal Hassan ⟦?salary⟧");
    expect(r.ok).toBe(false);
  });

  it("treats a badly formed name as unknown, never as markup", () => {
    const r = render("{{<b>x</b>}} {{}} {{a b}}", V);
    expect(r.unknown).toHaveLength(3);
    expect(r.parts.every((p) => p.kind !== "text" ||
      !p.text.includes("<b>"))).toBe(true);
  });
});

describe("merge engine: escapes and odd input", () => {
  it("a backslash makes the braces plain text", () => {
    const r = render("Write \\{{name}} to merge; {{name}} now.", V);
    expect(r.text).toBe("Write {{name}} to merge; Amal Hassan now.");
    expect(r.used).toEqual(["name"]);
  });

  it("an unterminated or single brace stays as written", () => {
    expect(render("a {{name and {x} }}", V).text).toBe("a {{name and {x} }}");
    expect(render("{ {{name}} }", V).text).toBe("{ Amal Hassan }");
  });

  it("a value that holds braces is not merged again", () => {
    const r = render("{{name}}", { name: "{{job_title}}" });
    expect(r.text).toBe("{{job_title}}");
    expect(r.used).toEqual(["name"]);
  });

  it("empty template gives empty text", () => {
    expect(render("", V)).toMatchObject({ text: "", ok: true });
  });
});

describe("merge engine: text out, no markup in", () => {
  it("a value with HTML stays literal text", () => {
    const evil = "<img src=x onerror=alert(1)>&amp;";
    const r = render("Hi {{name}}", { name: evil });
    expect(r.text).toBe(`Hi ${evil}`);
    expect(r.parts.every((p) => typeof p.text === "string")).toBe(true);
  });

  it("control characters and newlines in a value become one line", () => {
    expect(cleanValue("a\u0000b\r\nc\u0007")).toBe("ab c");
  });

  it("direction overrides in a value are removed", () => {
    const r = render("{{name}}", { name: "‮evil‬‏" });
    expect(r.text).toBe("evil");
  });
});

describe("merge engine: Arabic and right to left", () => {
  const AR = { name: "أمل حسن", job_title: "محللة", city: "Dubai" };

  it("fills an Arabic template with Arabic values, isolated", () => {
    const r = render("عزيزتي {{name}}، وظيفتك {{job_title}}.", AR);
    expect(r.text).toBe(`عزيزتي ${FSI}أمل حسن${PDI}، وظيفتك ` +
      `${FSI}محللة${PDI}.`);
  });

  it("isolates a Latin value inside an Arabic sentence", () => {
    const r = render("مكتبنا في {{city}}.", AR);
    expect(r.text).toBe(`مكتبنا في ${FSI}Dubai${PDI}.`);
  });

  it("isolates an Arabic value inside an English sentence only", () => {
    const r = render("Dear {{name}}, from {{city}}.", AR);
    expect(r.text).toBe(`Dear ${FSI}أمل حسن${PDI}, from Dubai.`);
  });

  it("reads direction from the first strong letter", () => {
    expect(directionOf("123 مرحبا")).toBe("rtl");
    expect(directionOf("12 Hello")).toBe("ltr");
    expect(directionOf("1234")).toBeNull();
  });

  it("an Arabic missing field is still marked", () => {
    const r = render("{{manager}}", AR);
    expect(r.missing).toEqual(["manager"]);
  });
});

describe("merge engine: paragraphs and legacy braces", () => {
  it("a blank line starts a paragraph and fields stay in theirs", () => {
    const r = render("One {{name}}.\n\nTwo {{job_title}}.", V);
    const p = paragraphsOf(r.parts);
    expect(p).toHaveLength(2);
    expect(p[1]!.map((x) => x.text).join("")).toBe("Two Analyst.");
  });

  it("old single-brace names become fields; others are kept", () => {
    const body = "{employee name}, {job title}; {purpose} {nope}";
    expect(fromLegacy(body, { "employee name": "name",
      "job title": "job_title" }))
      .toBe("{{name}}, {{job_title}}; {purpose} {nope}");
  });
});
