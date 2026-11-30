import { describe, expect, it } from "vitest";
import {
  NotificationPrefs,
  PREF_DEFAULTS,
  QuietHours,
  REPLY_TEXTS,
  TEMPLATE_TERMS,
  TEMPLATES,
} from "../src/index";
import { FORBIDDEN_AR, FORBIDDEN_EN, foldArabic, matchesOf }
  from "../../glossary/src/forbidden";

const holes = (s: string) =>
  [...s.matchAll(/\{([a-zA-Z]+)\}/g)].map((m) => m[1]).sort();

describe("TEMPLATES", () => {
  it("placeholders equal the declared vars in every copy", () => {
    for (const [kind, t] of Object.entries(TEMPLATES)) {
      const vars = Object.keys(t.vars).sort();
      for (const text of [t.en.subject + t.en.body,
        t.ar.subject + t.ar.body]) {
        expect([...new Set(holes(text))], kind).toEqual(vars);
      }
    }
  });
  it("no Arabic copy is marked reviewed", () => {
    for (const t of Object.values(TEMPLATES)) {
      expect(t.arReviewed).toBe(false);
    }
  });
  it("every term prefix names existing terms", () => {
    const keys = Object.keys(TEMPLATE_TERMS);
    for (const t of Object.values(TEMPLATES)) {
      for (const v of Object.values(t.vars)) {
        if (v.kind !== "term") continue;
        expect(keys.some((k) => k.startsWith(v.prefix)), v.prefix)
          .toBe(true);
      }
    }
  });
  it("English copy has no digit except the code's expiry", () => {
    for (const [kind, t] of Object.entries(TEMPLATES)) {
      const text = t.en.subject + t.en.body;
      const digits = text.match(/\d+/g) ?? [];
      expect(digits, kind).toEqual(kind === "channel-verify-code"
        ? ["10"] : []);
    }
  });
});

/** Every message text a person can receive, with a label for it. */
function allCopy(): [string, string, "en" | "ar"][] {
  const out: [string, string, "en" | "ar"][] = [];
  for (const [kind, t] of Object.entries(TEMPLATES)) {
    for (const l of ["en", "ar"] as const) {
      out.push([`${kind}.${l}.subject`, t[l].subject, l]);
      out.push([`${kind}.${l}.body`, t[l].body, l]);
    }
  }
  for (const [k, t] of Object.entries(TEMPLATE_TERMS)) {
    for (const l of ["en", "ar"] as const) out.push([k, t[l], l]);
  }
  for (const [k, t] of Object.entries(REPLY_TEXTS)) {
    for (const l of ["en", "ar"] as const) out.push([k, t[l], l]);
  }
  return out;
}

describe("message wording (LEDGER 24bs)", () => {
  it("scans a real set of texts", () => {
    expect(allCopy().length).toBeGreaterThan(60);
  });
  it("no text says approve, approval, reject, certified or legal", () => {
    // The glossary lists catch approve*; reject* is added here (the
    // verb is decline). The Arabic list covers موافقة and اعتماد.
    for (const [label, text, lang] of allCopy()) {
      const groups = lang === "ar" ? FORBIDDEN_AR : FORBIDDEN_EN;
      const t = lang === "ar" ? foldArabic(text) : text;
      for (const g of groups) {
        if (g.wpsRouteOnly === true) continue;
        expect(matchesOf(g, t), `${label}: ${g.id}`).toEqual([]);
      }
      if (lang === "en") {
        expect(/\b(approv\w*|reject\w*)\b/i.test(text), label)
          .toBe(false);
      }
    }
  });
  it("the scan catches planted words", () => {
    const en = FORBIDDEN_EN.find((g) => g.id === "approved")!;
    const ar = FORBIDDEN_AR.find((g) => g.id === "approved")!;
    expect(matchesOf(en, "Approval waiting approved").length).toBe(1);
    expect(matchesOf(ar, foldArabic("تمت الموافقة")).length).toBe(1);
  });
  it("sign off, decline and book are the words used", () => {
    expect(TEMPLATES["approval-pending"].en.subject)
      .toBe("Sign-off waiting: {subject}");
    expect(TEMPLATE_TERMS["outcome.approved"].en).toBe("signed off");
    expect(TEMPLATE_TERMS["outcome.rejected"].en).toBe("declined");
    expect(TEMPLATE_TERMS["outcome.booked"].en).toBe("booked");
  });
  it("stored codes are unchanged, so queued messages still render", () => {
    expect(Object.keys(TEMPLATE_TERMS)).toEqual(expect.arrayContaining([
      "outcome.approved", "outcome.rejected", "outcome.returned",
      "subject.expense-claim"]));
    expect(Object.keys(REPLY_TEXTS).sort()).toEqual(["ambiguous",
      "approved", "reasonPrompt", "refused", "rejected", "stale",
      "stopped"]);
  });
});

describe("preferences", () => {
  it("quiet hours need different start and end", () => {
    const r = QuietHours.safeParse({ enabled: true, start: "22:00",
      end: "22:00" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["end"]);
  });
  it("PREF_DEFAULTS parses", () => {
    expect(NotificationPrefs.safeParse(PREF_DEFAULTS).success).toBe(true);
    expect(PREF_DEFAULTS.kinds["approval-pending"]).toEqual(
      { email: true, whatsapp: false });
  });
});
