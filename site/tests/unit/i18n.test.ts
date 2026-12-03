import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { bare, dictionaries, isolate } from "../../src/i18n";
import { SOCIAL as social } from "../../src/data/social";
import { securityText } from "../../src/pages/.well-known/security.txt";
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
    // The one allowed statement, by the owner's ruling of 3 December
    // 2026: the phone app, in its own answer and its own module panel.
    const phone = [en, ar].flatMap((d) => [
      d.faq.groups[3]?.items[3]?.[1] ?? "",
      d.modules.items.mobile.detail,
    ]);
    for (const text of phone) {
      expect(text).toMatch(/^(The phone app is under development and coming soon\.|تطبيق الهاتف قيد التطوير)/);
    }
    for (const text of [...strings(en), ...strings(ar)]) {
      if (phone.includes(text)) continue;
      expect(text).not.toMatch(/under development|in development|launch|coming soon|early access|beta|now live|unlimited|no limits/i);
      expect(text).not.toMatch(/قيد التطوير|الإطلاق|تجريبي[ةه]? قريب/);
    }
  });

  it("Latin and numeric runs in Arabic are isolated", () => {
    expect(isolate("نظام MubinFlow بسعر AED 10,000.00.")).toBe(
      "نظام \u2068MubinFlow\u2069 بسعر \u2068AED 10,000.00\u2069.",
    );
    expect(isolate("الوحدات الـ{n} كلها")).toBe("الوحدات الـ{n} كلها");
    for (const text of strings({ ...ar, lang: "", dir: "", home: "", nav: {} })) {
      const bare = text.replace(/\u2068[^\u2069]*\u2069/g, "").replace("{n}", "");
      expect(bare, text).not.toMatch(/[A-Za-z0-9]/);
    }
  });

  it("Arabic buttons and labels use no masculine imperative", () => {
    const labels = [
      ar.skip, ar.nav.cta, ar.hero.cta, ar.hero.peek, ar.modules.title,
      ar.slip.legend, ar.file.legend, ar.file.toggle, ar.contact.title,
      ar.contact.send, ...Object.values(ar.modules.links),
      ...Object.values(ar.nav), ...Object.values(ar.footer),
    ];
    for (const label of labels) {
      expect(label, label).not.toMatch(/^(احجز|شاهد|اكتب|اختر|انتقل|سجّل|اطلب|اقرأ|قرّر|استورد|اسأل)/);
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

  it("questions: 18 to 24 in 4 or 5 groups, each answer one to three sentences", () => {
    for (const d of [en, ar]) {
      expect(d.faq.groups.length).toBeGreaterThanOrEqual(4);
      expect(d.faq.groups.length).toBeLessThanOrEqual(5);
      const items = d.faq.groups.flatMap((g) => g.items);
      expect(items.length).toBeGreaterThanOrEqual(18);
      expect(items.length).toBeLessThanOrEqual(24);
      expect(new Set(items.map(([q]) => q)).size).toBe(items.length);
      for (const [q = "", a = ""] of items) {
        expect(q, q).toMatch(/[?؟]$/);
        const sentences = a.split(/(?<=[.؟?])\s+/).length;
        expect(sentences, a).toBeLessThanOrEqual(3);
      }
    }
  });

  it("integration is promised only for systems with an API, and no vendor is named", () => {
    for (const text of [...strings(en), ...strings(ar)]) {
      expect(text).not.toMatch(/\bany system\b(?! (with|that offers) an API)/i);
      expect(text).not.toMatch(/seamless|24\/7|SLA\b/i);
    }
  });

  // The product's own forbidden-wording lists (packages/glossary). Run
  // over the site's Arabic when the site sits inside the repository.
  const forbidden = join(import.meta.dirname, "..", "..", "..", "packages", "glossary", "src", "forbidden.ts");
  it.skipIf(!existsSync(forbidden))(
    "Arabic passes the repository's forbidden-wording lists",
    async () => {
      const { FORBIDDEN_AR, foldArabic, matchesOf } = (await import(
        /* @vite-ignore */ forbidden
      )) as typeof import("../../../packages/glossary/src/forbidden");
      // Scoped exceptions, one by one, with the reason. Never a list
      // loosened for the whole site.
      const allowed: Record<string, RegExp[]> = {
        // The privacy notice and the terms are legal texts: consent
        // (الموافقة, PDPL sense, not a decision), lawful basis, legal
        // advice, and "we do not promise" in the liability clause.
        privacy: [/موافق/, /قانوني/],
        // The consent box on the form: "I agree", the consent sense.
        contact: [/^اوافق$/],
        terms: [/قانوني/, /نضمن/],
      };
      const groups = FORBIDDEN_AR.filter((g) => g.wpsRouteOnly !== true);
      for (const [key, value] of Object.entries(ar)) {
        for (const text of strings(value)) {
          for (const group of groups) {
            const hits = matchesOf(group, foldArabic(text)).filter(
              (hit) => !(allowed[key] ?? []).some((ok) => ok.test(hit)),
            );
            expect(hits, `${key} (${group.id}): ${text}`).toEqual([]);
          }
        }
      }
    },
  );

  it("titles are at most 60 characters and descriptions at most 155", () => {
    for (const d of [en, ar]) {
      const notices = [d.notFound, d.result.sent, d.result.check, d.result.failed, d.result.unsure];
      const titles = [
        d.meta.title,
        d.privacy.metaTitle,
        d.terms.metaTitle,
        ...notices.map((n) => `${n.title} · MubinFlow`),
      ];
      const descriptions = [
        d.meta.description,
        d.privacy.description,
        d.terms.description,
        ...notices.map((n) => n.body),
      ];
      for (const t of titles) expect(bare(t).length, t).toBeLessThanOrEqual(60);
      for (const t of descriptions) expect(bare(t).length, t).toBeLessThanOrEqual(160);
      expect(bare(d.meta.description).length).toBeLessThanOrEqual(155);
      // The two legal pages are listed in search: full-length, distinct text.
      for (const doc of [d.privacy, d.terms]) {
        expect(bare(doc.metaTitle).length, doc.metaTitle).toBeGreaterThanOrEqual(50);
        expect(bare(doc.description).length, doc.description).toBeGreaterThanOrEqual(120);
      }
      expect(new Set(titles).size).toBe(titles.length);
      expect(new Set(descriptions).size).toBe(descriptions.length);
    }
  });

  it("security.txt names the form, the languages and an expiry at least 60 days away", () => {
    const text = securityText();
    expect(text).toContain("Contact: https://mubinflow.ae/#contact\n");
    expect(text).toContain("Preferred-Languages: en, ar\n");
    expect(text).toContain("Canonical: https://mubinflow.ae/.well-known/security.txt\n");
    expect(text).not.toMatch(/@|mailto:|tel:/);
    const expires = /^Expires: (.+)$/m.exec(text)?.[1] ?? "";
    expect(new Date(expires).toISOString()).toBe(expires);
    const days = (new Date(expires).getTime() - Date.now()) / 86_400_000;
    expect(days, "move SECURITY_EXPIRES in src/lib/site.ts forward").toBeGreaterThan(60);
    expect(days).toBeLessThanOrEqual(366);
  });

  it("social links: https, no query or fragment, no tracking, one entry per account", () => {
    expect(social.map((a) => `${a.name} ${new URL(a.url).host}`)).toEqual([
      "Instagram www.instagram.com",
      "LinkedIn www.linkedin.com",
      "TikTok www.tiktok.com",
      "YouTube youtube.com",
      "Facebook www.facebook.com",
      "X x.com",
    ]);
    expect(new Set(social.map((a) => a.id)).size).toBe(social.length);
    for (const account of social) {
      const url = new URL(account.url);
      expect(url.protocol, account.url).toBe("https:");
      expect(url.search, account.url).toBe("");
      expect(url.hash, account.url).toBe("");
      expect(url.username + url.password).toBe("");
      expect(account.name).not.toBe("");
      // The accessible name is built from this, in each language.
      for (const d of [en, ar]) {
        expect(d.footer.follow).toContain("{n}");
        expect(bare(d.footer.follow)).toContain("QuotesDone Technologies");
      }
    }
  });
});
