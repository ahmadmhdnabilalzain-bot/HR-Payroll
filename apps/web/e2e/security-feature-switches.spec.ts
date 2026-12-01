import { expect, test } from "@playwright/test";

/*
 * The four security features are OFF by default (Feature switches). With
 * all four off, their Setup pages are not in the navigation or the All
 * pages index, and their URLs are refused: the route guard answers "This
 * page is outside your view." (nav/registry.ts), not the "not on for your
 * company" screen the module pages use. Runs on desktop and phone.
 */

/* `row` is the name the page's switch carries on Feature switches, where
 * it differs from the page's own name (the navigation and the index). */
const PAGES: readonly { title: string; row?: string; hash: string }[] = [
  { title: "Sign-in networks", hash: "#/setup/security/ip" },
  { title: "Mobile code sign-in", row: "Sign-in with a mobile code",
    hash: "#/setup/security/sign-in-code" },
  { title: "Support access", hash: "#/setup/security/support" },
  { title: "UAE Pass sign-in", hash: "#/setup/security/uae-pass" },
];

test("security pages are hidden and refused while their switches are off",
  async ({ page }) => {
    /* Defaults: every security switch reads Off in Feature switches. */
    await page.goto("/#/feature-switches");
    for (const p of PAGES) {
      await expect(page.getByRole("button",
        { name: `${p.row ?? p.title}: Off` }))
        .toHaveAttribute("aria-pressed", "false");
    }

    /* The Setup navigation lists its pages: on desktop the All pages
     * index, on phone the More menu's Setup list. None of the four
     * security pages is in it; Feature switches is (the sanity check). */
    await page.goto("/#/setup");
    if (test.info().project.name === "desktop") {
      await page.getByRole("button", { name: "All pages", exact: true })
        .click();
      const index = page.getByRole("dialog");
      await expect(index.getByRole("link", { name: "Feature switches" }))
        .not.toHaveCount(0);
      await index.getByRole("searchbox").fill("security");
      for (const p of PAGES) {
        await expect(index.getByRole("link", { name: p.title }))
          .toHaveCount(0);
      }
    } else {
      await page.getByRole("button", { name: "More", exact: true }).click();
      await page.getByRole("button", { name: "Setup", exact: true }).click();
      await expect(page.getByRole("link", { name: "Feature switches" }))
        .not.toHaveCount(0);
      for (const p of PAGES) {
        await expect(page.getByRole("link", { name: p.title }))
          .toHaveCount(0);
      }
    }

    /* Typing a security URL is refused: the outside-your-view screen,
     * and none of the page is shown. */
    for (const p of PAGES) {
      await page.goto(`/${p.hash}`);
      await expect(page.getByRole("heading", { level: 1, name:
        "This page is outside your view." })).toBeVisible();
      await expect(page.getByRole("heading", { name: p.title }))
        .toHaveCount(0);
    }
  });
