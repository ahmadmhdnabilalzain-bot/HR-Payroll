import { describe, expect, it } from "vitest";
import { dictionaries } from "../../src/i18n";
import { sample } from "../../src/lib/sample";

const { en, ar } = dictionaries;

function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, shape(v)]),
    );
  }
  return typeof value;
}

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (typeof value === "object" && value !== null) {
    return Object.values(value).flatMap(strings);
  }
  return [];
}

describe("dictionaries", () => {
  it("Arabic has the same keys and list lengths as English", () => {
    const a = shape(ar) as Record<string, Record<string, unknown>>;
    const e = shape(en) as Record<string, Record<string, unknown>>;
    expect(a).toEqual(e);
  });

  it("every rule, status and source in the sample has a label", () => {
    for (const line of sample.trace) {
      for (const rule of line.rules) {
        const shown = ["cap.base", "cap.overall"].includes(line.id);
        if (shown) continue;
        for (const d of [en, ar]) {
          expect(d.rules, rule.key).toHaveProperty(rule.key);
          expect(d.statusNames, rule.status).toHaveProperty(rule.status);
          expect(Object.keys(d.sources)).toContain(rule.source);
        }
      }
    }
  });

  it("copy rules: no L.L.C., no exclamation marks, no long dashes", () => {
    for (const text of [...strings(en), ...strings(ar)]) {
      expect(text).not.toMatch(/L\.?L\.?C/i);
      expect(text).not.toMatch(/[!—–]/);
    }
  });

  it("no statement about the product's stage, launch or customers", () => {
    // footer.soon describes the sister product Sonobolt, not MubinFlow.
    const own = (d: typeof en) => strings({ ...d, footer: { ...d.footer, soon: "" } });
    for (const text of [...own(en), ...own(ar)]) {
      expect(text).not.toMatch(/in development|launch|coming soon|early access|beta|now live|unlimited|no limits/i);
      expect(text).not.toMatch(/قيد التطوير|الإطلاق|تجريبي[ةه]? قريب/);
    }
  });

  it("Arabic copy uses Western digits only", () => {
    for (const text of strings(ar)) expect(text).not.toMatch(/[٠-٩۰-۹]/);
  });

  it("no phone number or e-mail address is printed, except the example", () => {
    for (const text of [...strings(en), ...strings(ar)]) {
      const cleaned = text.replace("name@company.ae", "");
      expect(cleaned).not.toMatch(/@/);
      expect(cleaned).not.toMatch(/\+?\d[\d\s-]{8,}\d/);
    }
  });
});
