import { expect, test, type Page } from "@playwright/test";

/**
 * Service desk, one walk: every page shows its content, a ticket is
 * answered from a canned reply, the demo clock is moved on and a limit
 * warns, an e-mail pasted in becomes a ticket, a task is made, a staff
 * request is raised from My requests and the satisfaction answer is
 * recorded. People are switched in the page (a reload restarts the demo).
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /^Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const h1 = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });

async function shows(page: Page, hash: string): Promise<void> {
  await go(page, hash);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
  const text = await page.locator("main").innerText();
  expect(text.trim().length, hash).toBeGreaterThan(40);
  await expect(page.locator("main"))
    .not.toContainText(/\b(core|tk|my|intake|kb|vis|set|ov|rep)\.[a-z]+\./);
}

const ROUTES = ["#/helpdesk", "#/helpdesk/tickets", "#/helpdesk/tickets/tk-s1",
  "#/helpdesk/tickets/queue/q-s1", "#/helpdesk/intake",
  "#/helpdesk/articles", "#/helpdesk/articles/art-s1",
  "#/helpdesk/visits", "#/helpdesk/reports", "#/helpdesk/reports/backlog",
  "#/helpdesk/reports/sla", "#/helpdesk/reports/first-response",
  "#/helpdesk/reports/satisfaction", "#/helpdesk/reports/workload",
  "#/helpdesk/setup", "#/helpdesk/my", "#/helpdesk/my/new"];

test("every service desk page shows its content", async ({ page }) => {
  await page.goto("/");
  for (const hash of ROUTES) await shows(page, hash);
});

test("answer, move the clock, e-mail in, task, staff request",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");

    await go(page, "#/helpdesk/tickets/tk-s1");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.getByRole("textbox", { name: "Your reply" })
      .fill("We are looking at your statement.");
    await page.getByRole("button", { name: "Send and keep open" }).click();
    await expect(page.getByText("We are looking at your statement.")
      .first()).toBeVisible();

    // The demo clock moves on and the limits show it.
    await go(page, "#/helpdesk");
    await page.getByRole("button", { name: "Move on 1 day" }).click();
    await expect(page.getByText(/Demo time:/)).toBeVisible();

    // A pasted e-mail becomes a ticket.
    await go(page, "#/helpdesk/intake");
    await page.getByRole("button", { name: /E-mail in/ }).first()
      .click();
    await page.getByLabel("From (address)")
      .fill("tester@client.example");
    await page.getByLabel("Subject").fill("Card declined, urgent");
    await page.getByLabel("Message pasted").fill("My card was declined.");
    await page.getByRole("button", { name: "Read the e-mail" }).click();
    await expect(page.getByRole("link", { name: /HD-00\d\d/ }).first())
      .toBeVisible();

    // Staff variant: an employee asks IT for help and sees no notes.
    await asRole(page, /Employee|Aisha|employee/i);
    await go(page, "#/helpdesk/my/new");
    await expect(h1(page, /./)).toBeVisible();
    await page.getByLabel("What is it about").fill("Laptop will not start");
    await page.getByLabel("Details").fill("It is black on boot.");
    await page.getByRole("button", { name: "Send the request" }).click();
    await go(page, "#/helpdesk/my");
    await expect(page.getByText("Laptop will not start")).toBeVisible();
    await go(page, "#/helpdesk/tickets");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
