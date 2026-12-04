import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import budget from "../../budget.json" with { type: "json" };
import address from "../../origin.json" with { type: "json" };
import launch from "../../launch.json" with { type: "json" };

const ORIGIN = address.origin;

const pages = [
  { lang: "en", path: "/", dir: "ltr" },
  { lang: "ar", path: "/ar/", dir: "rtl" },
] as const;
const widths = [320, 375, 768, 1280, 1440];
/**
 * The one launch switch decides whether search engines may list the site.
 * These checks follow it, so the same suite holds before and after launch.
 */
async function expectListing(page: Page) {
  const robots = page.locator('meta[name="robots"]');
  if (launch.launched) await expect(robots).toHaveCount(0);
  else await expect(robots).toHaveAttribute("content", /noindex/);
}

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function open(page: Page, path: string) {
  await page.goto(path, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
}

for (const p of pages) {
  test.describe(`home ${p.lang}`, () => {
    test("document language, direction and listing meta", async ({ page }) => {
      await open(page, p.path);
      await expect(page.locator("html")).toHaveAttribute("lang", p.lang);
      await expect(page.locator("html")).toHaveAttribute("dir", p.dir);
      await expectListing(page);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        `${ORIGIN}${p.path}`,
      );
      await expect(page.locator("h1")).toHaveCount(1);
    });

    test("axe finds no WCAG 2.2 AA violations in any state", async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await open(page, p.path);
      const scan = async () =>
        (await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze()).violations;
      expect(await scan()).toEqual([]);
      await page.locator("label[for=m-payroll]").click();
      await page.locator("label[for=line-5]").click();
      await page.locator("label[for=field-4]").click();
      await page.locator(".switch").click();
      await page.locator("form[data-contact] button").click();
      expect(await scan()).toEqual([]);
      await page.setViewportSize({ width: 375, height: 800 });
      expect(await scan()).toEqual([]);
    });

    for (const width of widths) {
      test(`no horizontal scroll at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await open(page, p.path);
        await page.locator(".switch").click();
        const overflow = await page.evaluate(() => {
          const root = document.documentElement;
          const wide = [...document.querySelectorAll("body *")]
            .filter((el) => {
              const r = el.getBoundingClientRect();
              return (
                r.width > 0 &&
                (r.right > root.clientWidth + 0.5 || r.left < -0.5) &&
                !el.closest(".sr-only, .hp, .skip") &&
                !el.classList.contains("sr-only")
              );
            })
            .map((el) => el.className || el.tagName);
          return { scroll: root.scrollWidth - root.clientWidth, wide };
        });
        expect(overflow.scroll).toBeLessThanOrEqual(0);
        expect(overflow.wide).toEqual([]);
      });
    }

    test("layout does not shift while loading (CLS)", async ({ page }) => {
      for (const width of [375, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(p.path, { waitUntil: "load" });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(600);
        const cls = await page.evaluate(
          () =>
            new Promise<number>((resolve) => {
              let total = 0;
              new PerformanceObserver((list) => {
                for (const e of list.getEntries()) {
                  const shift = e as PerformanceEntry & {
                    value: number;
                    hadRecentInput: boolean;
                  };
                  if (!shift.hadRecentInput) total += shift.value;
                }
              }).observe({ type: "layout-shift", buffered: true });
              setTimeout(() => resolve(total), 300);
            }),
        );
        test.info().annotations.push({
          type: "cls",
          description: `${p.lang} ${width}px: ${cls.toFixed(4)}`,
        });
        console.log(`CLS ${p.lang} ${width}px: ${cls.toFixed(4)}`);
        expect(cls).toBeLessThan(0.05);
      }
    });

    test("at most two filled buttons in any view", async ({ page }) => {
      for (const [width, height] of [
        [375, 812],
        [1440, 900],
      ] as const) {
        await page.setViewportSize({ width, height });
        await open(page, p.path);
        const worst = await page.evaluate(async (step) => {
          let max = 0;
          const end = document.documentElement.scrollHeight;
          for (let y = 0; y <= end; y += step) {
            window.scrollTo(0, y);
            await new Promise((r) => requestAnimationFrame(r));
            const seen = [...document.querySelectorAll(".btn--solid")].filter(
              (el) => {
                const r = el.getBoundingClientRect();
                return r.bottom > 0 && r.top < window.innerHeight;
              },
            ).length;
            max = Math.max(max, seen);
          }
          return max;
        }, 200);
        expect(worst).toBeLessThanOrEqual(2);
      }
    });

    test("choosing a payslip line shows that line's working", async ({ page }) => {
      await open(page, p.path);
      const shown = page.locator(".work__panel:visible");
      await expect(shown).toHaveCount(1);
      await expect(shown).toContainText("104.17");
      await page.locator("#line-4").focus();
      await page.keyboard.press("ArrowDown");
      await expect(page.locator("#line-5")).toBeChecked();
      await expect(shown).toHaveCount(1);
      await expect(shown).toContainText("10,000.00 × 60 × 1.5 ÷ (30 × 8 × 60)");
      await expect(shown).toContainText("62.50");
    });

    test("keyboard focus is visible on the payslip and the file", async ({ page }) => {
      await open(page, p.path);
      for (const id of ["#line-4", "#field-8"]) {
        await page.locator(id).focus();
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("ArrowUp");
        const outline = await page
          .locator(`${id} + label`)
          .evaluate((el) => getComputedStyle(el).outlineStyle);
        expect(outline).toBe("solid");
      }
    });

    test("the typo switch shows the validator's finding", async ({ page }) => {
      await open(page, p.path);
      const report = page.locator(".report__text:visible");
      await expect(report).toContainText("No errors, 0 warnings");
      await page.locator(".switch").click();
      await expect(report).toContainText("IBAN_CHECKSUM");
      await expect(report).toContainText("Not confirmed by MOHRE or a bank test");
    });

    test("reduced motion removes animation and transition", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, p.path);
      const motion = await page.evaluate(() => {
        const panel = document.querySelector(".work__panel--4");
        const mark = document.querySelector("#line-4 + label");
        if (panel === null || mark === null) return null;
        return {
          animation: getComputedStyle(panel).animationName,
          transition: getComputedStyle(mark, "::before").transitionDuration,
          scroll: getComputedStyle(document.documentElement).scrollBehavior,
        };
      });
      expect(motion).toEqual({ animation: "none", transition: "0s", scroll: "auto" });
    });

    test("no third-party request, cookie or storage", async ({ page, context }) => {
      const hosts = new Set<string>();
      page.on("request", (r) => hosts.add(new URL(r.url()).hostname));
      await open(page, p.path);
      expect([...hosts]).toEqual(["127.0.0.1"]);
      expect(await context.cookies()).toEqual([]);
      const stored = await page.evaluate(
        () => localStorage.length + sessionStorage.length,
      );
      expect(stored).toBe(0);
    });

    test("no inline script or style, so the strict CSP holds", async ({ page }) => {
      await open(page, p.path);
      const inline = await page.evaluate(() => ({
        // The FAQ data block (application/ld+json) is data, not a script
        // the browser runs; the questions test checks it under the CSP.
        scripts: [...document.scripts].filter(
          (s) => !s.src && s.type !== "application/ld+json",
        ).length,
        styles: document.querySelectorAll("style").length,
        attrs: document.querySelectorAll("[style]").length,
      }));
      expect(inline).toEqual({ scripts: 0, styles: 0, attrs: 0 });
    });

    test("contact form: errors, then an honest answer when not connected", async ({
      page,
    }) => {
      await open(page, p.path);
      const form = page.locator("form[data-contact]");
      await form.locator("button").click();
      await expect(form.locator("#c-name")).toBeFocused();
      await expect(form.locator("#c-name")).toHaveAttribute("aria-invalid", "true");
      // Name, e-mail, message and the consent box; the subject has a default.
      await expect(form.locator(".field__error:visible")).toHaveCount(4);
      await expect(form.locator("#c-consent")).not.toBeChecked();
      await expect(form.locator('input[name="subject"][value="demo"]')).toBeChecked();
      const sent: Record<string, unknown>[] = [];
      await page.route("**/api/contact", (route) => {
        sent.push(route.request().postDataJSON() as Record<string, unknown>);
        return route.fulfill({ status: 503, body: "{}" });
      });
      await form.locator("#c-name").fill("Test");
      await form.locator("#c-email").fill("test@example.ae");
      await form.locator("#c-message").fill("Hello");
      // Everything is filled but the box: nothing is sent.
      await form.locator("button").click();
      await expect(form.locator("#c-consent")).toBeFocused();
      await expect(form.locator("#c-consent")).toHaveAttribute("aria-invalid", "true");
      await expect(form.locator("#c-consent-error")).toBeVisible();
      expect(sent).toHaveLength(0);
      await form.locator("#c-consent").check();
      await form.locator('input[name="subject"][value="privacy"]').check();
      await form.locator("button").click();
      await expect.poll(() => sent.length).toBe(1);
      expect(sent[0]).toMatchObject({ consent: true, subject: "privacy", name: "Test" });
      await expect(form.locator(".agree a")).toHaveAttribute(
        "href",
        p.lang === "ar" ? "/ar/privacy/" : "/privacy/",
      );
      await expect(form.locator("[data-status]")).toHaveAttribute(
        "data-state",
        "error",
      );
      await expect(form.locator(".field__error:visible")).toHaveCount(0);
    });
  });
}

test("Arabic mirrors the layout and keeps file contents left to right", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "/ar/");
  const box = async (sel: string) => {
    const b = await page.locator(sel).first().boundingBox();
    if (b === null) throw new Error(`${sel} is not visible`);
    return b;
  };
  expect((await box(".brand")).x).toBeGreaterThan((await box(".site-header .btn")).x);
  expect((await box(".slip")).x).toBeGreaterThan((await box(".work")).x);
  expect((await box(".slip__label")).x).toBeGreaterThan(
    (await box(".slip__amount")).x,
  );
  await expect(page.locator(".sif")).toHaveAttribute("dir", "ltr");
  const tracking = await page
    .locator("h1")
    .evaluate((el) => getComputedStyle(el).letterSpacing);
  expect(["0px", "normal"]).toContain(tracking);
});

const everyPage = [
  "/", "/ar/", "/privacy/", "/ar/privacy/", "/terms/", "/ar/terms/",
];

test("every page: axe clean, one h1, listing meta, hreflang pair, no cookies", async ({
  page,
  context,
}) => {
  for (const path of everyPage) {
    for (const width of [1280, 375]) {
      await page.setViewportSize({ width, height: 800 });
      await open(page, path);
      const found = (await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze())
        .violations;
      expect(found, `${path} at ${width}`).toEqual([]);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${path} at ${width}`).toBeLessThanOrEqual(0);
    }
    await expect(page.locator("h1")).toHaveCount(1);
    await expectListing(page);
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(1);
    await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${ORIGIN}${path}`,
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      `${ORIGIN}/og.png`,
    );
    expect(await page.title()).not.toBe("");
  }
  expect(await context.cookies()).toEqual([]);
});

test("header: four anchors, current section marked, phone menu", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "/");
  const nav = page.locator(".site-nav a");
  await expect(nav).toHaveCount(4);
  const header = await page.locator(".site-header").boundingBox();
  expect(header?.height ?? 999).toBeLessThan(90);
  await page.locator("#uae").scrollIntoViewIfNeeded();
  await page.evaluate(() => document.querySelector("#uae")?.scrollIntoView({ block: "center" }));
  await expect(page.locator('.site-nav a[aria-current="true"]')).toHaveAttribute("href", "#uae");

  await page.setViewportSize({ width: 375, height: 800 });
  await open(page, "/");
  await expect(page.locator(".site-nav")).toBeHidden();
  await expect(page.locator(".site-header .btn--solid")).toBeVisible();
  await page.locator(".menu summary").click();
  await expect(page.locator(".menu__list a")).toHaveCount(5);
  await page.locator(".menu__list a").nth(1).click();
  await expect(page).toHaveURL(/#fit$/);
  await expect(page.locator(".menu__list")).toBeHidden();
});

test("footer and legal pages link up in both languages", async ({ page }) => {
  for (const [home, privacy, terms] of [
    ["/", "/privacy/", "/terms/"],
    ["/ar/", "/ar/privacy/", "/ar/terms/"],
  ] as const) {
    await open(page, home);
    await expect(page.locator(".site-footer nav")).toHaveCount(3);
    await expect(page.locator(".agree a")).toHaveAttribute("href", privacy);
    await page.locator(`.site-footer a[href="${privacy}"]`).click();
    await expect(page).toHaveURL(new RegExp(`${privacy}$`));
    await expect(page.locator("main section")).toHaveCount(8);
    await page.locator(`.site-footer a[href="${terms}"]`).click();
    await expect(page).toHaveURL(new RegExp(`${terms}$`));
    await expect(page.locator("main section")).toHaveCount(11);
    // The terms carry no article numbers; the privacy notice does.
    await expect(page.locator("main")).not.toContainText(/Article \d|المادة \d/);
    // header links on an inner page lead back to the home page
    await page.locator(".site-footer a").filter({ hasText: /Modules|الوحدات/ }).click();
    await expect(page).toHaveURL(new RegExp(`${home}#modules$`));
  }
});

test("questions: grouped, one open at a time, and the FAQ data equals the page", async ({ page }) => {
  for (const path of ["/", "/ar/"]) {
    const blocked: string[] = [];
    page.on("console", (m) => {
      if (/Content Security Policy/i.test(m.text())) blocked.push(m.text());
    });
    await open(page, path);
    const items = page.locator(".faq details");
    const count = await items.count();
    expect(count).toBeGreaterThanOrEqual(18);
    expect(await page.locator(".faq__group > h3").count()).toBeGreaterThanOrEqual(4);
    await expect(items.first().locator("p")).toBeHidden();
    await items.first().locator("summary").click();
    await expect(items.first().locator("p")).toBeVisible();
    await items.nth(1).locator("summary").click();
    await expect(items.nth(1).locator("p")).toBeVisible();
    await expect(items.first().locator("p")).toBeHidden();

    const shown = await items.evaluateAll((all) =>
      all.map((d) => [
        d.querySelector("summary")?.textContent?.trim() ?? "",
        d.querySelector("p")?.textContent?.trim() ?? "",
      ]),
    );
    const data = JSON.parse(
      (await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}",
    ) as { "@type": string; mainEntity: { name: string; acceptedAnswer: { text: string } }[] };
    expect(data["@type"]).toBe("FAQPage");
    // The data carries the same text without the invisible bidi isolates.
    const plain = (x: string) => x.replace(/[\u2066-\u2069]/g, "");
    expect(data.mainEntity.map((q) => [q.name, q.acceptedAnswer.text])).toEqual(
      shown.map(([q = "", a = ""]) => [plain(q), plain(a)]),
    );
    expect(JSON.stringify(data)).not.toMatch(/[\u2066-\u2069]/);
    expect(blocked).toEqual([]);
  }
});

test("launch files exist and follow the launch switch", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Allow: /");
  const home = await request.get("/");
  if (launch.launched) {
    expect(robots).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`);
    expect(home.headers()["x-robots-tag"]).toBeUndefined();
  } else {
    expect(robots).not.toContain("Sitemap:");
    expect(home.headers()["x-robots-tag"]).toMatch(/noindex/);
  }
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const path of everyPage) expect(sitemap).toContain(`<loc>${ORIGIN}${path}</loc>`);
  expect((await request.get("/og.png")).ok()).toBe(true);
});

test("the grid holds every module and opens one description at a time", async ({
  page,
}) => {
  for (const path of ["/", "/ar/"]) {
    await open(page, path);
    await expect(page.locator(".tiles .tile")).toHaveCount(23);
    await expect(page.locator(".tiles .tile svg.micon")).toHaveCount(23);
    await expect(page.locator(".tiles .panel")).toHaveCount(23);
    const open1 = page.locator(".tiles .panel:visible");
    // Nothing is open until the visitor picks a module.
    await expect(open1).toHaveCount(0);
    await page.locator("label[for=m-tax]").click();
    await expect(open1).toHaveCount(1);
    await expect(open1).toHaveAttribute("id", "module-tax");
    await expect(page).toHaveURL(/#module-tax$/);
    // keyboard: arrow keys move between modules
    await page.locator("#m-tax").focus();
    await page.keyboard.press("ArrowDown");
    await expect(open1).toHaveAttribute("id", "module-sales");
    // "Close" in the panel works on its own, and the address forgets the module.
    await open1.locator(".panel__close").click();
    await expect(open1).toHaveCount(0);
    await expect(page).not.toHaveURL(/#module-/);
    const thin = await page
      .locator(".tiles .panel")
      .evaluateAll(
        (els) => els.filter((el) => (el.textContent ?? "").trim().length < 60).length,
      );
    expect(thin).toBe(0);
  }
});

test("a module link opens that module, and a group chip filters the grid", async ({
  page,
}) => {
  await open(page, "/#module-payroll");
  const shown = page.locator(".tiles .panel:visible");
  await expect(shown).toHaveAttribute("id", "module-payroll");
  await expect(shown).toContainText("104.17");
  await page.locator("label[for=g-finance]").click();
  await expect(page.locator(".tiles .tile:visible")).toHaveCount(3);
  // The open module is not in this group, so its panel closes.
  await expect(shown).toHaveCount(0);
  await page.locator("label[for=g-all]").click();
  await expect(page.locator(".tiles .tile:visible")).toHaveCount(23);
  // "works with" opens the sibling module in place
  await page.locator("label[for=m-payroll]").click();
  await page.locator("#module-payroll .with a").first().click();
  await expect(shown).toHaveCount(1);
  await expect(shown).toHaveAttribute("id", "module-leave");
});

test("the module grid starts inside the first screen", async ({ page }) => {
  for (const [width, height] of [
    [1440, 900],
    [375, 812],
  ] as const) {
    await page.setViewportSize({ width, height });
    await open(page, "/");
    const box = await page.locator(".tiles .tile").first().boundingBox();
    expect(box?.y ?? Infinity).toBeLessThan(height - 60);
  }
});

test("the language link switches between the two pages", async ({ page }) => {
  await open(page, "/");
  await page.locator(".site-header .lang").click();
  await expect(page).toHaveURL(/\/ar\/$/);
  await page.locator(".site-header .lang").click();
  await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/$/);
});

test("real screens: the first one loads on a laptop, none on a phone's first view, each has text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, "/");
  const lead = page.locator(".hero .shot img");
  await expect(lead).toBeVisible();
  await expect
    .poll(() => lead.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true);
  for (const img of await page.locator(".shot img").all()) {
    expect(await img.getAttribute("alt")).toMatch(/fictional demo data/);
    expect(await img.getAttribute("width")).toBe("1280");
    expect(await img.getAttribute("height")).toBe("800");
  }
  // The chosen module's panel shows its screen under the text.
  await page.locator('label[for="m-hiring"]').click();
  const shot = page.locator("#module-hiring .shot img");
  await shot.scrollIntoViewIfNeeded();
  await expect
    .poll(() => shot.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true);
  // A module that is not built throughout shows no screen.
  await expect(page.locator("#module-inventory .shot")).toHaveCount(0);

  // The first screen's image is in view on a laptop: fetched at once.
  await expect(lead).toHaveAttribute("loading", "eager");
  await expect(lead).toHaveAttribute("fetchpriority", "high");
  await page.setViewportSize({ width: 375, height: 812 });
  await open(page, "/");
  await expect(page.locator(".hero .shot")).toBeHidden();
});

test("unknown addresses get the not-found page with HTTP 404, in the right language", async ({
  page,
}) => {
  for (const [path, lang, heading, home] of [
    ["/no-such-page/", "en", "Page not found", "/"],
    ["/deep/er/missing", "en", "Page not found", "/"],
    ["/ar/no-such-page/", "ar", "الصفحة غير موجودة", "/ar/"],
  ] as const) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.locator("h1")).toHaveText(heading);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator("main .btn--solid")).toHaveAttribute("href", home);
    await expect(page.locator("main .missing__demo")).toHaveAttribute("href", `${home}#contact`);
    const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(results.violations, path).toEqual([]);
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(over, `${path} at ${width}`).toBeLessThanOrEqual(0);
    }
  }
});

test("titles and social tags carry no invisible direction marks; HSTS is in the headers file", async ({
  page,
  request,
}) => {
  for (const path of everyPage) {
    await page.goto(path);
    const texts = await page.evaluate(() => [
      document.title,
      ...[...document.querySelectorAll("meta[content]")].map((m) => m.getAttribute("content") ?? ""),
    ]);
    for (const text of texts) expect(text, `${path}: ${text}`).not.toMatch(/[\u2066-\u2069]/);
    // No developer comments ship in the HTML (a scanner reads them as hints).
    expect(await (await request.get(path)).text(), `${path} has an HTML comment`).not.toContain("<!--");
  }
  const headers = await (await request.get("/_headers")).text();
  expect(headers).toContain("Strict-Transport-Security: max-age=31536000\n");
  expect(headers).not.toMatch(/includeSubDomains|preload/);
  // Cross-origin isolation is complete (COOP, COEP, CORP), and the host's
  // default "Access-Control-Allow-Origin: *" is removed: nothing here is
  // meant to be read by other sites.
  expect(headers).toContain("Cross-Origin-Embedder-Policy: require-corp\n");
  expect(headers).toContain("! Access-Control-Allow-Origin\n");
});

test("icons, manifest and the social image load under the cross-origin headers", async ({
  page,
  request,
}) => {
  const problems: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(m.text());
  });
  page.on("requestfailed", (r) => problems.push(`${r.url()} ${r.failure()?.errorText ?? ""}`));
  for (const path of ["/", "/ar/"]) {
    const response = await page.goto(path);
    const headers = response?.headers() ?? {};
    expect(headers["cross-origin-opener-policy"]).toBe("same-origin");
    expect(headers["cross-origin-resource-policy"]).toBe("same-origin");
    expect(headers["cross-origin-embedder-policy"]).toBe("require-corp");
    const hrefs = await page.evaluate(() => ({
      ico: document.querySelector('link[rel="icon"][href$=".ico"]')?.getAttribute("href"),
      svg: document.querySelector('link[rel="icon"][type="image/svg+xml"]')?.getAttribute("href"),
      touch: document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute("href"),
      manifest: document.querySelector('link[rel="manifest"]')?.getAttribute("href"),
    }));
    expect(hrefs).toEqual({
      ico: "/favicon.ico",
      svg: "/favicon.svg",
      touch: "/app-icon-180.png",
      manifest: "/site.webmanifest",
    });
    // Fetched by the page itself, as a browser would, under its own policy.
    const loaded = await page.evaluate(async (urls) => {
      const out: Record<string, number> = {};
      for (const url of urls) out[url] = (await fetch(url)).status;
      return out;
    }, ["/favicon.ico", "/favicon.svg", "/app-icon-180.png", "/app-icon-512.png", "/site.webmanifest", "/og.png"]);
    for (const [url, status] of Object.entries(loaded)) expect(status, url).toBe(200);
    const shown = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          const img = new Image();
          img.onload = () => resolve(img.naturalWidth);
          img.onerror = () => resolve(0);
          img.src = "/og.png";
        }),
    );
    expect(shown).toBe(1200);
  }
  const manifest = (await (await request.get("/site.webmanifest")).json()) as {
    name: string;
    display: string;
    icons: { src: string; sizes: string }[];
  };
  expect(manifest.name).toBe("MubinFlow");
  expect(manifest.display).toBe("browser");
  expect(manifest.icons.map((i) => i.sizes)).toEqual(["180x180", "512x512"]);
  for (const icon of manifest.icons) expect((await request.get(icon.src)).status()).toBe(200);
  const ico = await (await request.get("/favicon.ico")).body();
  expect([ico.readUInt16LE(2), ico.readUInt16LE(4)]).toEqual([1, 3]);
  expect(problems).toEqual([]);
});

test("every page: its own title and description, and no sideways scroll on a phone", async ({
  page,
}) => {
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const path of everyPage) {
    for (const width of [320, 375]) {
      await page.setViewportSize({ width, height: 700 });
      await page.goto(path);
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(over, `${path} at ${width}`).toBeLessThanOrEqual(0);
    }
    titles.add(await page.title());
    descriptions.add(
      (await page.locator('meta[name="description"]').getAttribute("content")) ?? "",
    );
  }
  expect(titles.size).toBe(everyPage.length);
  expect(descriptions.size).toBe(everyPage.length);
  expect([...titles, ...descriptions].every((text) => text.length > 10)).toBe(true);
});

test("the form shows a state for each outcome: limit, server failure, refusal, success", async ({
  page,
}) => {
  await open(page, "/");
  const form = page.locator("form[data-contact]");
  const status = form.locator("[data-status]");
  const fill = async () => {
    await fillContact(form);
  };
  await expect(form.locator('input[name="subject"]')).toHaveCount(3);
  for (const code of [429, 504, 500, 502, 503, 422, 403]) {
    await page.unroute("**/api/contact");
    await page.route("**/api/contact", (route) => route.fulfill({ status: code, body: "{}" }));
    await fill();
    await form.locator("button").click();
    await expect(status, String(code)).toHaveAttribute("data-state", "error");
    // The limit has its own sentence; every other failure the general one.
    await expect(status).toHaveText(
      code === 429
        ? "Too many requests from this connection. Please wait a minute and try again."
        : code === 504
          ? "Your request may have been sent. If you have no reply within two working days, please send it once more."
          : "Could not send your request. Please try again in a few minutes.",
    );
    // What the visitor wrote is kept after a failure.
    await expect(form.locator("#c-message")).toHaveValue("Hello");
    await expect(form.locator("button")).toBeEnabled();
  }
  await page.unroute("**/api/contact");
  // The connection drops after the request left: it may have arrived.
  await page.route("**/api/contact", (route) => route.abort());
  await form.locator("button").click();
  await expect(status).toHaveAttribute("data-state", "error");
  await expect(status).toHaveText(
    "Your request may have been sent. If you have no reply within two working days, please send it once more.",
  );
  // Offline, nothing left the browser: the plain failure sentence.
  await page.context().setOffline(true);
  await form.locator("button").click();
  await expect(status).toHaveText("Could not send your request. Please try again in a few minutes.");
  await page.context().setOffline(false);
  await page.unroute("**/api/contact");
  await page.route("**/api/contact", (route) => route.fulfill({ status: 200, body: '{"ok":true}' }));
  await form.locator("button").click();
  await expect(status).toHaveAttribute("data-state", "ok");
  await expect(status).toHaveText("Request sent. We will reply by e-mail.");
  await expect(form.locator("#c-message")).toHaveValue("");
  await expect(form.locator("#c-consent")).not.toBeChecked();
});

/** Fills the contact form with a valid message and ticks the box. */
async function fillContact(form: Locator) {
  await form.locator("#c-name").fill("Test");
  await form.locator("#c-email").fill("test@example.ae");
  await form.locator("#c-message").fill("Hello");
  await form.locator("#c-consent").check();
}

test("a slow send says so for the whole wait, in both languages", async ({ page }) => {
  for (const [path, sending] of [
    ["/", "Sending. This can take several seconds."],
    ["/ar/", "جارٍ الإرسال. قد يستغرق ذلك عدة ثوانٍ."],
  ] as const) {
    await open(page, path);
    const form = page.locator("form[data-contact]");
    const status = form.locator("[data-status]");
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/api/contact", async (route) => {
      await held;
      await route.fulfill({ status: 200, body: '{"ok":true}' });
    });
    await fillContact(form);
    await form.locator("button").click();
    // Announced to a screen reader, visible, and the button cannot be pressed twice.
    await expect(status).toHaveText(sending);
    await expect(status).toHaveAttribute("aria-live", "polite");
    await expect(status).toBeVisible();
    await expect(form.locator("button")).toBeDisabled();
    await expect(form).toHaveAttribute("aria-busy", "true");
    // Still the same after longer than a real send takes to start looking broken.
    await page.waitForTimeout(1500);
    await expect(status).toHaveText(sending);
    await expect(form.locator("button")).toBeDisabled();
    release();
    await expect(status).toHaveAttribute("data-state", "ok");
    await expect(form.locator("button")).toBeEnabled();
    await expect(form).not.toHaveAttribute("aria-busy", "true");
    await page.unroute("**/api/contact");
  }
});

test("the rate limit has its own sentence in Arabic too", async ({ page }) => {
  await open(page, "/ar/");
  const form = page.locator("form[data-contact]");
  await page.route("**/api/contact", (route) => route.fulfill({ status: 429, body: "{}" }));
  await fillContact(form);
  await form.locator("button").click();
  await expect(form.locator("[data-status]")).toHaveText(
    "طلبات كثيرة من هذا الاتصال. يُرجى الانتظار دقيقة ثم المحاولة مرة أخرى.",
  );
});

test("the phone menu opens, closes on Escape and returns focus to its button", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of ["/", "/ar/"]) {
    await open(page, path);
    const menu = page.locator("details.menu");
    await expect(menu).toBeVisible();
    await menu.locator("summary").click();
    await expect(menu).toHaveAttribute("open", "");
    await expect(menu.locator("a").first()).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(menu.locator("a").first()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).not.toHaveAttribute("open", "");
    await expect(menu.locator("summary")).toBeFocused();
    // A choice closes it too.
    await menu.locator("summary").click();
    await menu.locator("a").first().click();
    await expect(menu).not.toHaveAttribute("open", "");
    // It is a disclosure, not a trap: when focus moves past its last
    // link it closes, and so does a tap anywhere outside it.
    await page.goto(path);
    await menu.locator("summary").click();
    const links = await menu.locator("a").count();
    for (let i = 0; i < links; i++) await page.keyboard.press("Tab");
    await expect(menu.locator("a").last()).toBeFocused();
    await expect(menu).toHaveAttribute("open", "");
    await page.keyboard.press("Tab");
    await expect(menu).not.toHaveAttribute("open", "");
    await menu.locator("summary").click();
    await expect(menu).toHaveAttribute("open", "");
    await page.mouse.click(180, 760); // below the open menu
    await expect(menu).not.toHaveAttribute("open", "");
    // Tapping its own button still toggles it, without reopening.
    await menu.locator("summary").click();
    await expect(menu).toHaveAttribute("open", "");
    await menu.locator("summary").click();
    await expect(menu).not.toHaveAttribute("open", "");
  }
});

// Owner's defect, 3 December 2026: on a phone the first module's panel was
// open at load and pushed 21 of the 23 tiles out of sight.
test("module grid on a phone: nothing open at load, a tile opens and closes its own panel", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of ["/", "/ar/"]) {
    await open(page, path);
    const open_ = page.locator(".tiles .panel:visible");
    const layout = () =>
      page.evaluate(() => {
        const top = document.querySelector(".suite")?.getBoundingClientRect().top ?? 0;
        return [...document.querySelectorAll<HTMLElement>(".tiles .tile")]
          .filter((tile) => tile.offsetParent !== null)
          .map((tile) => Math.round(tile.getBoundingClientRect().top - top));
      });
    await expect(open_).toHaveCount(0);
    // One quiet line says what the tiles do, since nothing is open yet.
    await expect(page.locator(".suite__hint")).toHaveText(
      path === "/" ? "Choose a module to see what it does." : /اختيار وحدة/,
    );
    const first = await layout();
    expect(first).toHaveLength(23);
    expect(first.filter((y) => y < 1.5 * 812).length).toBeGreaterThanOrEqual(8);

    // A tile opens its panel directly under its own row.
    const tile = page.locator('label[for="m-leave"]');
    await tile.click();
    await expect(open_).toHaveCount(1);
    const panel = page.locator("#module-leave");
    await expect(panel).toBeVisible();
    const [t, p] = await Promise.all([tile.boundingBox(), panel.boundingBox()]);
    const gap = (p?.y ?? 0) - ((t?.y ?? 0) + (t?.height ?? 0));
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThan(48);
    // The same tile closes it again.
    await tile.click();
    await expect(open_).toHaveCount(0);
    await page.mouse.move(0, 0); // a tile under the pointer lifts by 2 px
    await page.waitForTimeout(300);
    expect(await layout()).toEqual(first);

    // A group and back to "All": the same state as at load.
    await tile.click();
    await page.locator('label[for="g-pay"]').click();
    await expect(open_).toHaveCount(0);
    await page.locator('label[for="g-all"]').click();
    await expect(open_).toHaveCount(0);
    await page.mouse.move(0, 0);
    await page.waitForTimeout(300);
    expect(await layout()).toEqual(first);
  }
});

const allRoutes = [
  ...everyPage,
  "/no-such-page/",
  "/ar/no-such-page/",
  "/sent/",
  "/ar/sent/",
  "/check-form/",
  "/ar/check-form/",
  "/not-sent/",
  "/ar/not-sent/",
  "/maybe-sent/",
  "/ar/maybe-sent/",
];

test("reflow: at 320 px with text at 200% no route scrolls sideways", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const overflow = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
  for (const path of allRoutes) {
    await page.goto(path);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    expect(await overflow(), path).toBeLessThanOrEqual(0);
    if (path !== "/" && path !== "/ar/") continue;
    // The home pages also with every module panel and every answer open.
    const modules = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLInputElement>('input[name="module"]')].map((i) => i.id),
    );
    for (const id of modules) {
      await page.evaluate((x) => {
        (document.getElementById(x) as HTMLInputElement).checked = true;
      }, id);
      expect(await overflow(), `${path} ${id}`).toBeLessThanOrEqual(0);
    }
    await page.evaluate(() => {
      for (const d of document.querySelectorAll<HTMLDetailsElement>(".faq details")) {
        d.removeAttribute("name");
        d.open = true;
      }
    });
    expect(await overflow(), `${path} questions open`).toBeLessThanOrEqual(0);
  }
});

test("touch targets on a phone are at least 44 px high", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of ["/", "/ar/", "/privacy/", "/ar/terms/"]) {
    await page.goto(path);
    const short = await page.evaluate(() =>
      [
        ...document.querySelectorAll<HTMLElement>(
          ".site-header .btn, .site-header .brand, details.menu summary, .lang, .chips label, .site-footer a, form button, .panel__close",
        ),
      ]
        .filter((el) => el.offsetParent !== null)
        .map((el) => ({
          what: el.className || el.tagName,
          text: (el.textContent ?? "").trim().slice(0, 20),
          height: Math.round(el.getBoundingClientRect().height),
        }))
        .filter((x) => x.height < 44),
    );
    expect(short, path).toEqual([]);
  }
});

test("a form post without scripts lands on a result page, in the form's language", async ({
  page,
  browser,
}) => {
  for (const [path, lang] of [
    ["/sent/", "en"],
    ["/check-form/", "en"],
    ["/not-sent/", "en"],
    ["/ar/sent/", "ar"],
    ["/ar/check-form/", "ar"],
    ["/ar/not-sent/", "ar"],
    ["/maybe-sent/", "en"],
    ["/ar/maybe-sent/", "ar"],
  ] as const) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    const home = lang === "ar" ? "/ar/" : "/";
    await expect(page.locator("main .btn--solid")).toHaveAttribute(
      "href",
      path.endsWith("/sent/") ? home : `${home}#contact`,
    );
    const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(results.violations, path).toEqual([]);
  }
  const sitemap = await (await page.request.get("/sitemap.xml")).text();
  expect(sitemap).not.toMatch(/sent|check-form/);

  // With scripts off the browser's own checks run (the form is not marked
  // novalidate in the markup), and the form posts as a form.
  const context = await browser.newContext({ javaScriptEnabled: false });
  const plain = await context.newPage();
  await plain.goto("/");
  const form = plain.locator("form[data-contact]");
  await expect(form).not.toHaveAttribute("novalidate", "");
  await expect(form).toHaveAttribute("method", "post");
  await expect(form).toHaveAttribute("action", "/api/contact");
  expect(await form.locator("#c-name").evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);
  expect(await form.locator("#c-consent").evaluate((el: HTMLInputElement) => el.required)).toBe(true);
  await expect(plain.locator("noscript")).toHaveCount(0);
  await context.close();
});

test("page weight: the first load on a phone stays inside the budget", async ({ browser }) => {
  for (const path of ["/", "/ar/"]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
    const page = await context.newPage();
    let bytes = 0;
    page.on("response", async (response) => {
      const body = await response.body().catch(() => null);
      if (body !== null) bytes += body.byteLength;
    });
    await page.goto(path, { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    // The local server does not compress, so this counts more than a
    // visitor downloads: the budget is met with room to spare.
    expect(Math.round(bytes / 1024), `${path}: ${Math.round(bytes / 1024)} kB`).toBeLessThanOrEqual(
      budget.phoneFirstLoadKB,
    );
    await context.close();
  }
});

test("footer: the company's social links are plain links with names, opened safely", async ({
  page,
}) => {
  const expected = [
    ["Instagram", "https://www.instagram.com/quotesdone.technologies"],
    ["LinkedIn", "https://www.linkedin.com/company/quotesdone/"],
    ["TikTok", "https://www.tiktok.com/@quotesdone.technologies"],
    ["YouTube", "https://youtube.com/@quotesdone.technologies"],
    ["Facebook", "https://www.facebook.com/share/1Bm84ttJGy/"],
  ] as const;
  for (const path of ["/", "/ar/", "/privacy/"]) {
    const hosts: string[] = [];
    page.on("request", (r) => hosts.push(new URL(r.url()).host));
    await page.goto(path);
    const links = page.locator('.site-footer a[target="_blank"]');
    await expect(links).toHaveCount(expected.length);
    for (const [i, [name, href]] of expected.entries()) {
      const link = links.nth(i);
      await expect(link).toHaveAttribute("href", href);
      await expect(link).toHaveAttribute("rel", "noopener noreferrer");
      await expect(link).toHaveText(name);
      await expect(link).toHaveAccessibleName(
        path.startsWith("/ar") ? new RegExp(`QuotesDone Technologies.*على.*${name}`) : `QuotesDone Technologies on ${name}`,
      );
      expect(new URL(href).search).toBe("");
    }
    // Nothing is loaded from any of those sites.
    expect(hosts.filter((host) => !/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host))).toEqual([]);
    const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(results.violations, path).toEqual([]);
  }
});
