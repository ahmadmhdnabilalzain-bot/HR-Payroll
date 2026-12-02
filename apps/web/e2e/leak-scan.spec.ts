import { appendFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";
import { finLeakRoutesOn, leakRoutes, leakRoutesOn, xtraLeakRoutes }
  from "./leak-routes";
import { settleRoute } from "./leak-settle";
import { grantSeatKeys, seatMenuName, SALES_SEAT_KEYS,
  switchOnSalesSeats } from "./seat-menu";
import { switchPensionExtrasOn } from "./pension-extras-helpers";

const routes = leakRoutes();
const routesOn = leakRoutesOn();
/** The Engagement extras' routes, walked with their switches on. */
const xtraRoutes = xtraLeakRoutes();
/** The walk for the bank: the default routes, then the switched-on ones. */
const walkFor = (role: Role, tenant: Tenant | null): string[] => [
  ...(tenantRoutes(tenant)[role] ?? []),
  ...(tenant === null ? routesOn[role] ?? [] : []),
];
const tenantRoutes = (tenant: string | null): ReturnType<typeof leakRoutes> =>
  tenant === null ? routes : leakRoutes(tenant);

/**
 * With "Hide amounts" on, no screen of any role may show a figure:
 * not in text, aria-labels, titles, SVG labels, the tab title, the
 * explain panel, the search palette or a toast. Walks every route
 * each role may open (e2e/leak-routes.d, kept honest by the unit test
 * tests/unit/leak-routes.test.ts) at 1440 x 900.
 *
 * The same walk runs once more for the insurer and the contractor
 * (`?tenant=najma`, `?tenant=mirsal`,
 * `?tenant=elnilein`): their own people and pay, and the
 * routes of modules they do not have (which must answer "not on for
 * your company", never a figure). The tenant passes use the five core
 * seats; the bank's pass keeps all eighteen (the fourteen seats and the
 * four sales and service desk seats).
 */
const NAMED = ["hr", "gm", "manager", "employee", "it", "finance_officer",
  "accountant", "pro_coordinator", "office_admin", "compliance_officer",
  "fleet_manager", "recruiter", "branch_manager", "auditor_readonly"];
/** Every seat the route lists name beyond those: a seat a module brings
 * is walked with no edit here (e2e/seat-menu.ts). */
const ROLES: readonly string[] = [...NAMED, ...grantSeatKeys()];
type Role = string;
const ROLE_NAME: Record<string, RegExp> = {
  hr: /^HR manager/, gm: /^General manager/, manager: /^Team manager/,
  employee: /^Employee/, it: /^IT manager/,
  finance_officer: /^Finance officer/, accountant: /^Accountant/,
  pro_coordinator: /^PRO coordinator/, office_admin: /^Office admin/,
  compliance_officer: /^Compliance officer/, fleet_manager: /^Fleet manager/,
  recruiter: /^Recruiter/, branch_manager: /^Branch manager/,
  auditor_readonly: /^Auditor/,
};

/** All text a viewer or a screen reader could read right now. */
async function visibleText(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [document.title, document.body.innerText];
    const attrs = ["aria-label", "title", "alt", "placeholder",
      "aria-valuetext", "aria-description", "data-tip", "data-label"];
    for (const el of document.querySelectorAll("*")) {
      for (const a of attrs) {
        const v = el.getAttribute(a);
        if (v) out.push(v);
      }
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement
        || el instanceof HTMLSelectElement) out.push(el.value);
      if (el instanceof SVGElement) {
        const t = el.textContent;
        if (t && el.children.length === 0) out.push(t);
      }
    }
    return out;
  });
}

async function leaks(page: Page, where: string): Promise<string[]> {
  const found = new Set<string>();
  for (const text of await visibleText(page)) {
    for (const [rule, hit] of findMoney(text)) {
      const at = text.indexOf(hit);
      const ctx = text.slice(Math.max(0, at - 30), at + hit.length + 20)
        .replace(/\s+/g, " ");
      found.add(`${where} [${rule}] "${hit}" in "${ctx}"`);
    }
  }
  return [...found];
}

/** Hover the chart marks so tooltips draw, then read them. */
async function hoverCharts(page: Page): Promise<void> {
  const marks = page.locator("main svg :is(rect, circle, path)[tabindex]");
  const n = Math.min(await marks.count(), 3);
  for (let i = 0; i < n; i++) {
    await marks.nth(i).hover({ timeout: 300, force: true })
      .catch(() => undefined);
  }
  const plots = page.locator("main svg[role=img], main svg:has(title)");
  for (let i = 0; i < Math.min(await plots.count(), 3); i++) {
    const box = await plots.nth(i).boundingBox({ timeout: 300 })
      .catch(() => null);
    if (box === null) continue;
    for (const f of [0.2, 0.5, 0.8]) {
      await page.mouse.move(box.x + box.width * f, box.y + box.height / 2);
    }
  }
}

/** Open each figure's explain panel (first few), read, close. */
async function openExplains(page: Page): Promise<string[]> {
  const out: string[] = [];
  const btns = page.locator("main button[aria-haspopup=dialog]");
  const n = Math.min(await btns.count(), 2);
  for (let i = 0; i < n; i++) {
    await btns.nth(i).click({ timeout: 500 }).catch(() => undefined);
    out.push(...await leaks(page, "explain"));
    await page.keyboard.press("Escape");
  }
  return out;
}

/**
 * The module switches the scan turns on with the address: `?on=` is
 * read when the app loads (tenant/tenant.ts), so a load of the same
 * address sets them, not a route. Pay to several accounts and the
 * direct bank payment status (e2e/leak-routes.s/pay-extras.json).
 */
const MODULE_SWITCHES = ["acct-split", "bank-status"];

/**
 * Turns the features on as HR, before the walk: the module switches
 * (by the address), the development plans (a switch in the demo state,
 * so it holds for every seat after it), the bank's Direct bank payment
 * setting with one supplier batch sent over the Demo channel, so the
 * status page shows its amounts, and the four performance extras (also
 * switches in the demo state). Idempotent: a switch that is already on
 * is left alone. The three B3 switches (pre-boarding, the candidate portal,
 * benefits) are turned on from the feature switches page, below.
 */
async function switchOnFeatures(page: Page): Promise<void> {
  await page.goto(`/?on=${MODULE_SWITCHES.join(",")}`);
  await page.getByRole("heading", { level: 1 }).waitFor();
  await pickRole(page, "hr");
  await page.evaluate(() => { location.hash = "#/talent-extras"; });
  const row = page.locator('[data-feature="devplan"]');
  await expect(row).toBeVisible();
  if (await row.getByRole("button", { name: "Switch on" }).count()) {
    await row.getByRole("button", { name: "Switch on" }).click();
    await expect(row).toContainText("On");
  }
  await page.evaluate(() => { location.hash = "#/bankchan/status"; });
  const direct = page.getByRole("button", {
    name: "Turn on Direct bank payment" });
  if (await direct.count()) {
    await direct.click();
    await expect(page.getByText(/^Direct bank payment is on\./))
      .toBeVisible();
  }
  await page.evaluate(() => {
    location.hash = "#/bankchan/supplier/batch-s2";
  });
  const send = page.getByRole("button", {
    name: "Send over the Demo channel" });
  if (await send.count()) await send.click();
  // The pension extras (the rate table and the journal), on the same
  // Feature switches page. Idempotent, as the row above is.
  await switchPensionExtrasOn(page);
  // The B3 switches (pre-boarding, the candidate portal, benefits) on the
  // Feature switches page. Idempotent, as the rows above are.
  await page.evaluate(() => { location.hash = "#/feature-switches"; });
  for (const id of ["preboarding", "candidate", "benefits"]) {
    const row = page.locator(`[data-feature="${id}"]`);
    await expect(row).toBeVisible();
    const off = row.getByRole("button", { name: /: Off$/ });
    if (await off.count()) {
      await off.click();
      await expect(row.getByRole("button", { name: /: On$/ })).toBeVisible();
    }
  }
  // The four performance extras, on `#/perf-extras` (perf/switches).
  await page.evaluate(() => { location.hash = "#/perf-extras"; });
  for (const id of ["pip", "feedback", "competency", "values"]) {
    const perf = page.locator(`[data-feature="${id}"]`);
    await expect(perf).toBeVisible();
    if (await perf.getByRole("button", { name: "Switch on" }).count()) {
      await perf.getByRole("button", { name: "Switch on" }).click();
    }
    await expect(perf).toContainText("On");
  }
}

/**
 * Turns the four B6 time switches on as HR, on their own page (`#/b6`),
 * the same way as the development plans: readers, location, mileage,
 * streaks, then the team board (it needs streaks). Each row's button
 * reads "Turn on" while its switch is off and "Turn off" once on.
 * Idempotent: a switch that is already on is left alone.
 */
async function switchOnB6(page: Page): Promise<void> {
  await page.evaluate(() => { location.hash = "#/b6"; });
  for (const id of ["readers", "location", "mileage", "streaks", "board"]) {
    const row = page.locator(`[data-feature="${id}"]`).first();
    await expect(row).toBeVisible();
    const turnOn = row.getByRole("button", { name: "Turn on" }).first();
    if (!(await turnOn.count())) continue;
    await turnOn.click();
    await expect(row.getByRole("button", { name: "Turn off" }).first())
      .toBeVisible();
  }
}

/**
 * The mileage claim sheet: a dialog on My expenses, shown once the
 * mileage switch is on. Its figures must honour Hide amounts too.
 */
async function mileageSheetLeaks(page: Page, at: string): Promise<string[]> {
  const claim = page.getByRole("button", { name: "Mileage claim" });
  if (!(await claim.count())) return [];
  await claim.first().click({ timeout: 2000 }).catch(() => undefined);
  const out = await leaks(page, `${at} mileage claim sheet`);
  await page.keyboard.press("Escape");
  return out;
}

/**
 * Turns the three B8 features on, each from its own Setup page (the
 * shared feature row; its button reads "<name>: Off" until switched on).
 * The walk of `leak-routes.s` then reaches their pages.
 */
const B8_SETUP: readonly [string, string][] = [
  ["directory-sync", "#/directory-sync/setup"],
  ["notice-channels", "#/notice-channels/setup"],
  ["esign-provider", "#/esign-provider/setup"],
];

async function switchOnB8(page: Page): Promise<void> {
  for (const [feature, hash] of B8_SETUP) {
    await page.evaluate((h) => { location.hash = h; }, hash);
    const row = page.locator(`[data-feature="${feature}"]`);
    await expect(row).toBeVisible();
    const pressed = row.locator("button[aria-pressed]");
    if ((await pressed.getAttribute("aria-pressed")) !== "true") {
      await pressed.click();
    }
    await expect(pressed).toHaveAttribute("aria-pressed", "true");
  }
}

/**
 * Turns the geofence on from the Feature switches page (as HR). The
 * switch is in the demo state, so it holds for every seat after it, and
 * the switched-on routes (e2e/leak-routes.s/geofence.json) are walked.
 */
async function switchOnGeofence(page: Page): Promise<void> {
  await page.evaluate(() => { location.hash = "#/feature-switches"; });
  const row = page.locator('[data-feature="geofence"]');
  await expect(row).toBeVisible();
  const off = row.getByRole("button", { name: /: Off$/ });
  if (await off.count()) await off.click();
  await expect(row.getByRole("button", { name: /: On$/ })).toBeVisible();
}

async function pickRole(page: Page, role: Role): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  const who = ROLE_NAME[role] ?? seatMenuName(role);
  await page.getByRole("menuitemradio", { name: who }).first()
    .click({ timeout: 5000 });
  const hide = page.getByRole("button", { name: /Hide amounts|Show amounts/ })
    .first();
  // LEAK_CONTROL=1 leaves amounts showing: the scan must then find many.
  if (process.env["LEAK_CONTROL"] === "1") return;
  if ((await hide.getAttribute("aria-pressed")) !== "true") {
    await hide.click();
  }
  await expect(hide).toHaveAttribute("aria-pressed", "true");
}

/** The tenants the second pass walks (the bank is the default pass). */
const TENANTS = ["najma", "mirsal", "elnilein"] as const;
type Tenant = (typeof TENANTS)[number];
const TENANT_ROLES: readonly Role[] = ["hr", "gm", "manager", "employee",
  "it"];

/** The address of the app for a tenant (the default when null). */
const startAt = (tenant: Tenant | null): string =>
  tenant === null ? "/" : `/?tenant=${tenant}`;

/** Names the walk's output files: none for the bank, `.najma` for a
 * tenant. */
const tag = (tenant: Tenant | null): string =>
  tenant === null ? "" : `.${tenant}`;

/**
 * Turns the two Engagement extras on from Setup, as HR, in this tab (the
 * switches stay for the tab across a role change). Call it on a loaded
 * page; the caller picks the walking role afterwards.
 */
async function switchExtrasOn(page: Page): Promise<void> {
  await pickRole(page, "hr");
  await page.evaluate(() => { location.hash = "#/engage-extras"; });
  for (const title of ["Polls", "Recognition points and rewards"]) {
    await page.getByRole("listitem").filter({
      has: page.getByRole("heading", { name: title, exact: true }),
    }).getByRole("button", { name: "Switch on" }).click();
  }
}

/**
 * One seat's walk. With `extras` the switches are turned on first and the
 * walk reads the extras' routes (xtra.json); otherwise the tenant's list.
 */
/** The six hiring extras, as their rows on the switches page. */
const HIRE_FEATURES = ["stages", "internal", "boards", "video", "tags",
  "verifylink"] as const;

/**
 * Turns every hiring extra on as HR (the switches are in the demo state,
 * so they hold for every seat after it). A switch already on is left
 * alone.
 */
async function switchOnHiring(page: Page): Promise<void> {
  await page.evaluate(() => { location.hash = "#/hire-extras"; });
  for (const f of HIRE_FEATURES) {
    const row = page.locator(`[data-feature="${f}"]`);
    await expect(row).toBeVisible();
    const turn = row.getByRole("button", { name: "Turn on" });
    if (!(await turn.count())) continue;
    await turn.click();
    await expect(row).toContainText("On");
  }
}

/** The finance switches, each switched on in the page by HR or the GM
 * (the same click as the b7 specs), before the switched-on walk. */
async function finSwitchesOn(page: Page): Promise<void> {
  for (const f of ["connectors", "filedrop", "einvx"]) {
    await page.evaluate((h) => { location.hash = h; },
      `#/fin-switch/${f}`);
    await page.locator(`[data-feature="${f}"]`)
      .getByRole("button", { name: "Switch on" }).click();
  }
}

async function hiddenWalk(page: Page, role: Role, tenant: Tenant | null,
  extras = false, finOn = false): Promise<void> {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(startAt(tenant));
  await page.getByRole("heading", { level: 1 }).waitFor();
  if (extras) await switchExtrasOn(page);
  if (tenant === null && SALES_SEAT_KEYS.includes(role)) {
    await pickRole(page, "hr");
    await switchOnSalesSeats(page);
  }
  await pickRole(page, role);
  if (tenant === null) {
    await pickRole(page, "hr");
    await switchOnFeatures(page);
    await switchOnB6(page);
    await switchOnB8(page);
    await switchOnHiring(page);
    await switchOnGeofence(page);
    await pickRole(page, role);
  }
  if (finOn) await finSwitchesOn(page);
  const bad: string[] = [];
  const at = (tenant === null ? role : `${tenant} ${role}`) +
    (finOn ? " finance on" : "");
  const name = `${tag(tenant)}${extras ? ".xtra" : ""}${finOn ? ".on" : ""}`;
  const list = extras ? xtraRoutes[role] ?? []
    : finOn ? finLeakRoutesOn()[role] ?? [] : walkFor(role, tenant);
  for (const hash of list) {
    if (process.env["LEAK_OUT"]) appendFileSync(
      `${process.env["LEAK_OUT"]}${name}.prog`,
      `${Date.now()} ${role} ${hash}\n`);
    await page.evaluate((h) => { location.hash = h; }, hash);
    await settleRoute(page, hash);
    bad.push(...await leaks(page, `${at} ${hash}`));
    await hoverCharts(page);
    bad.push(...await leaks(page, `${at} ${hash} (hover)`));
    bad.push(...(await openExplains(page))
      .map((l) => `${at} ${hash} ${l}`));
    if (hash === "#/me/expenses") {
      bad.push(...await mileageSheetLeaks(page, `${at} ${hash}`));
    }
  }
  // The search palette: every result it offers for a few queries.
  await page.evaluate(() => { location.hash = "#/"; });
  await page.getByRole("heading", { level: 1 }).first().waitFor();
  for (const q of ["a", "pay", "1", "net", "aed"]) {
    const box = page.getByRole("combobox");
    await expect(async () => {
      if (!(await box.isVisible())) await page.keyboard.press("Control+k");
      await expect(box).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 10000 });
    await box.fill(q);
    bad.push(...await leaks(page, `${at} palette "${q}"`));
    await page.keyboard.press("Escape");
    await expect(box).toBeHidden();
  }
  const all = [...new Set(bad)];
  const out = process.env["LEAK_OUT"];
  if (out !== undefined) appendFileSync(`${out}${name}.${role}.txt`,
    all.join("\n") + "\n");
  expect(all).toEqual([]);
}

for (const role of ROLES) {
  test(`no amount shows while hidden: ${role}`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "1440 x 900 only");
    test.setTimeout(600_000);
    await hiddenWalk(page, role, null);
  });
}

for (const role of ROLES) {
  if (xtraRoutes[role] === undefined) continue;
  test(`no amount shows while hidden with extras on: ${role}`,
    async ({ page }, info) => {
      test.skip(info.project.name !== "desktop", "1440 x 900 only");
      test.setTimeout(600_000);
      await hiddenWalk(page, role, null, true);
    });
}

// The finance pages, with the three switches on (HR and the GM only).
for (const role of ["hr", "gm"] as const) {
  test(`no amount shows while hidden, finance switches on: ${role}`,
    async ({ page }, info) => {
      test.skip(info.project.name !== "desktop", "1440 x 900 only");
      test.setTimeout(600_000);
      await hiddenWalk(page, role, null, false, true);
    });
}

for (const tenant of TENANTS) {
  for (const role of TENANT_ROLES) {
    test(`no amount shows while hidden: ${tenant}, ${role}`,
      async ({ page }, info) => {
        test.skip(info.project.name !== "desktop", "1440 x 900 only");
        test.setTimeout(600_000);
        await hiddenWalk(page, role, tenant);
      });
  }
}

const ACT = new RegExp("^(approve|agree|decline|save|send|mark|resolve|" +
  "decide|confirm|hold|release|submit|accept|sign off|record|add|request|" +
  "undo)\\b", "i");

/** What a person reads after acting: the toast, the page, the labels. */
async function actionWalk(page: Page, role: Role, tenant: Tenant | null)
  : Promise<void> {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(startAt(tenant));
  await page.getByRole("heading", { level: 1 }).waitFor();
  if (tenant === null && SALES_SEAT_KEYS.includes(role)) {
    await pickRole(page, "hr");
    await switchOnSalesSeats(page);
  }
  await pickRole(page, role);
  const bad: string[] = [];
  const at = tenant === null ? role : `${tenant} ${role}`;
  if (tenant === null) {
    await pickRole(page, "hr");
    await switchOnFeatures(page);
    await switchOnB6(page);
    await switchOnB8(page);
    await switchOnHiring(page);
    await switchOnGeofence(page);
    await pickRole(page, role);
  }
  for (const hash of walkFor(role, tenant)) {
    await page.evaluate((h) => { location.hash = h; }, hash);
    await settleRoute(page, hash);
    if (process.env["LEAK_OUT"]) appendFileSync(
      `${process.env["LEAK_OUT"]}${tag(tenant)}.actprog`,
      `${Date.now()} ${hash}\n`);
    const acts = page.locator("main button:visible").filter({
      hasText: ACT });
    const n = Math.min(await acts.count(), 2);
    for (let i = 0; i < n; i++) {
      const b = acts.nth(i);
      const on = await b.isEnabled({ timeout: 300 })
        .catch(() => false);
      if (!on) continue;
      await b.click({ timeout: 500 }).catch(() => undefined);
      await page.waitForTimeout(150);
      bad.push(...await leaks(page, `${at} ${hash} after action`));
      await page.keyboard.press("Escape");
    }
  }
  const all = [...new Set(bad)];
  const out = process.env["LEAK_OUT"];
  if (out !== undefined) appendFileSync(
    `${out}.act${tag(tenant)}.${role}.txt`, all.join("\n") + "\n");
  expect(all).toEqual([]);
}

for (const role of ROLES) {
  test(`no amount shows after an action while hidden: ${role}`,
    async ({ page }, info) => {
      test.skip(info.project.name !== "desktop", "1440 x 900 only");
      test.setTimeout(600_000);
      await actionWalk(page, role, null);
    });
}

for (const tenant of TENANTS) {
  for (const role of TENANT_ROLES) {
    test(`no amount shows after an action while hidden: ${tenant}, ${role}`,
      async ({ page }, info) => {
        test.skip(info.project.name !== "desktop", "1440 x 900 only");
        test.setTimeout(600_000);
        await actionWalk(page, role, tenant);
      });
  }
}
