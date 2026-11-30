import { expect, test, type Page } from "@playwright/test";

/**
 * Meetings and the Meeting assistant (LEDGER 24dd, 24dc), one walk.
 * A manager schedules a meeting, picks a person by name and sees their
 * availability; the invited employee finds it in the bell and To-do and
 * proposes another time; the manager moves it. After a meeting the
 * organiser pastes notes, runs the assistant, reads its rules, edits and
 * accepts a proposed task (it lands on the assignee's My tasks), takes
 * one back, and the audit trail has the lines. Home, My week, the team
 * calendar, the palette and the absence page carry the meetings; the IT
 * manager sees no pay; Hide amounts is untouched; HR's "Waiting for a
 * decision" stays at four; and the list is in Arabic, right to left.
 * The phone project runs a short smoke.
 */
async function asRole(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const main = (page: Page) => page.locator("main");

const NOTES = "Decision: keep the Thursday cover plan.\n" +
  "Open: who covers the weekend?\n" +
  "Jose to send the roster by Sunday.\n" +
  "Shamma will book the room tomorrow.";

test("phone smoke: Home card, list, form, no sideways scroll, 44px",
  async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "the phone's short walk");
    await page.goto("/");
    await go(page, "#/meetings");
    await expect(h1(page)).toHaveText("Meetings");
    await expect(page.getByText("Weekly team stand-up").first())
      .toBeVisible();
    const link = page.locator("[data-new-meeting]");
    await expect(link).toBeVisible();
    const box = await link.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await link.click();
    await expect(h1(page)).toHaveText("Schedule a meeting");
    const send = page.getByRole("button", { name: "Send the invite" });
    await expect(send).toBeVisible();
    expect((await send.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    const wide = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      win: window.innerWidth }));
    expect(wide.doc).toBeLessThanOrEqual(wide.win + 1);
    // The Home card, as the employee on this seat.
    await asRole(page, /^Employee/);
    await go(page, "#/home");
    await expect(page.locator("[data-today-meetings]")).toBeVisible();
    const sched = page.locator("[data-schedule-link]");
    await expect(sched).toBeVisible();
    expect((await sched.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  });

test("schedule, invite, propose another time, move; notes, assistant, "
  + "tasks, audit", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one walk, desktop size");
  test.setTimeout(300_000);
  await page.goto("/");

  // HR's "Waiting for a decision" is four before anything is done.
  await expect(page.getByText(/Waiting for a decision.*4|4.*Waiting for/s)
    .first()).toBeVisible();

  // 1) A manager schedules a meeting.
  await asRole(page, /Team manager/);
  await go(page, "#/meetings");
  await expect(h1(page)).toHaveText("Meetings");
  await page.locator("[data-new-meeting]").click();
  await expect(h1(page)).toHaveText("Schedule a meeting");
  await page.getByLabel("Search by name").fill("Jose");
  await page.getByRole("button", { name: "Add Jose Reyes" }).click();
  await page.getByLabel("Search by name").fill("Rafiq");
  await page.getByRole("button", { name: "Add Rafiq Hossain" }).click();
  await expect(page.getByRole("button", { name: "Remove Jose Reyes" }))
    .toBeVisible();
  await expect(page.getByText("2 of 30 people chosen")).toBeVisible();
  // Their availability is shown.
  await expect(page.getByText(/Availability on/).first()).toBeVisible();
  await page.getByLabel("Start time").selectOption("11:00");
  await page.getByLabel("Length").selectOption("60");
  await page.getByLabel("Title").fill("Cover plan check");
  await page.getByLabel("Agenda").fill("Thursday cover.\nWeekend rota.");
  await page.getByLabel("Meeting link (https)").fill("ftp://nope");
  await page.getByRole("button", { name: "Send the invite" }).click();
  await expect(page.getByRole("alert")).toContainText("https://");
  await page.getByLabel("Meeting link (https)")
    .fill("https://meet.example.test/cover-plan");
  await page.getByRole("button", { name: "Send the invite" }).click();
  await expect(h1(page)).toHaveText("Cover plan check");
  await expect(page).toHaveURL(/#\/meetings\/MT-0004$/);
  await expect(main(page).getByText("Thursday cover.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Open the meeting link/ }))
    .toHaveAttribute("href", "https://meet.example.test/cover-plan");
  await expect(main(page).getByText("Waiting for a reply")).toHaveCount(2);

  // 2) The employee finds the invite in the bell and the To-do.
  await asRole(page, /^Employee/);
  await go(page, "#/home");
  await expect(page.getByText("Reply to the invitation: Cover plan check")
    .first()).toBeVisible();
  await page.getByRole("button", { name: /Notifications, \d+ unread/ })
    .click();
  await expect(page.getByText(/invited you to Cover plan check/).first())
    .toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  await go(page, "#/meetings/MT-0004");
  await page.getByRole("button", { name: "Propose another time" }).click();
  await page.getByLabel("Date").fill("2026-10-29");
  await page.getByLabel("Time", { exact: true }).fill("15:00");
  await page.getByLabel("Note (optional)").fill("Clash with training");
  await page.getByRole("button", { name: "Send the proposed time" }).click();
  await expect(main(page).getByText("Proposed another time").first())
    .toBeVisible();

  // The manager moves the meeting to the proposed time.
  await asRole(page, /Team manager/);
  await go(page, "#/meetings/MT-0004");
  await page.getByRole("button", { name: /^Move to / }).click();
  await expect(main(page).getByText("29 October 2026, 15:00 to 16:00"))
    .toBeVisible();

  // Another invitee accepts, then declines, then takes the reply back.
  // (The employee seat is the only other seat here, so it replies as
  // that person again after the move asked everyone to reply afresh.)
  await asRole(page, /^Employee/);
  await go(page, "#/meetings/MT-0004");
  await page.getByRole("button", { name: "Accept", exact: true }).click();
  await expect(main(page).getByText("Accepted").first()).toBeVisible();
  await page.getByRole("button", { name: "Decline", exact: true }).click();
  await expect(main(page).getByText("Declined").first()).toBeVisible();
  await page.getByRole("button", { name: "Take back my reply" }).click();
  await expect(main(page).getByText("Waiting for a reply").first())
    .toBeVisible();

  // 3) After the meeting: the organiser pastes notes.
  await asRole(page, /Team manager/);
  await go(page, "#/meetings/MT-0001");
  await expect(h1(page)).toHaveText("Weekly team stand-up");
  await page.getByLabel("Paste or dictate notes").fill(NOTES);
  await page.getByRole("button", { name: "Run the Meeting assistant" })
    .click();
  await expect(main(page).getByRole("listitem")
    .filter({ hasText: /^Keep the Thursday cover plan\.$/ }))
    .toBeVisible();
  await expect(main(page).getByRole("listitem")
    .filter({ hasText: /^Who covers the weekend\?$/i }))
    .toBeVisible();
  await expect(main(page).getByText("Proposed tasks")).toBeVisible();
  // Nothing is a task until accepted; the rules are open to read.
  await expect(main(page).getByText("Nothing becomes a task until you " +
    "accept it.")).toBeVisible();
  const rules = page.getByTestId("rules-used");
  await rules.locator("summary").click();
  await expect(rules.getByText("Rule 1")).toBeVisible();
  await expect(rules.getByText(/sends nothing out/).first()).toBeVisible();
  await rules.locator("summary").click();

  // Edit a proposed task, then accept it.
  const first = page.locator("li").filter({ has:
    page.locator("input[value='Send the roster']") });
  await expect(first).toBeVisible();
  const title = first.getByLabel("Task");
  await title.fill("Send the weekend roster");
  await first.getByRole("button", { name: "Save changes" }).click();
  const edited = page.locator("li").filter({ has:
    page.locator("input[value='Send the weekend roster']") });
  await edited.getByRole("button", { name: "Accept", exact: true }).click();
  await expect(main(page).getByText("Accepted as a task")).toBeVisible();
  // The assistant is locked while a task is accepted.
  await expect(page.getByRole("button", { name: "Run the Meeting assistant" }))
    .toBeDisabled();

  // The assignee sees it in My tasks.
  await asRole(page, /^Employee/);
  await go(page, "#/me/tasks");
  await expect(main(page).getByText("Send the weekend roster").first())
    .toBeVisible();

  // The organiser takes it back; it leaves My tasks.
  await asRole(page, /Team manager/);
  await go(page, "#/meetings/MT-0001");
  await page.getByRole("button", { name: "Take back", exact: true }).click();
  await expect(main(page).getByText("Task taken back.")).toHaveCount(0);
  await asRole(page, /^Employee/);
  await go(page, "#/me/tasks");
  await expect(main(page).getByText("Send the weekend roster"))
    .toHaveCount(0);

  // The audit trail holds the lines.
  await asRole(page, /^HR manager/);
  await go(page, "#/reports/audit");
  await expect(h1(page)).toHaveText("Audit trail");
  await expect(main(page).getByText(/scheduled the meeting MT-0004/).first())
    .toBeVisible();
  await expect(main(page).getByText(/saved notes for the meeting MT-0001/)
    .first()).toBeVisible();
  await expect(main(page)
    .getByText(/accepted a proposed task from the meeting MT-0001/)
    .first()).toBeVisible();
  await expect(main(page)
    .getByText(/took back a decision on a proposed task from/)
    .first()).toBeVisible();
  // Private notes never reach the trail.
  await expect(main(page).getByText("who covers the weekend")).toHaveCount(0);
});

test("Home cards, My week, team calendar, palette, absence link, IT and "
  + "Hide amounts", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one walk, desktop size");
  test.setTimeout(240_000);
  await page.goto("/");

  // Today's meetings on the employee and the manager Homes.
  await asRole(page, /^Employee/);
  await go(page, "#/home");
  const card = page.locator("[data-today-meetings]");
  await expect(card).toContainText("Weekly team stand-up");
  await expect(card).toContainText("09:00 to 09:30");
  await expect(card.locator("[data-meeting-join]")).toHaveAttribute("href",
    /^https:\/\//);
  await card.getByRole("link", { name: "Open Weekly team stand-up" }).click();
  await expect(h1(page)).toHaveText("Weekly team stand-up");
  await asRole(page, /Team manager/);
  await go(page, "#/home");
  await expect(page.locator("[data-today-meetings]"))
    .toContainText("One-to-one: Arjun and Jose");
  await page.locator("[data-schedule-link]").click();
  await expect(h1(page)).toHaveText("Schedule a meeting");

  // My week lists the week's meetings; the team calendar the month's.
  await go(page, "#/desk/week");
  const week = page.locator("[data-week-meetings]");
  await expect(week).toContainText("Weekly team stand-up");
  await go(page, "#/time-off");
  await expect(page.locator("[data-month-meetings]")).toBeVisible();

  // The palette opens the form.
  await go(page, "#/home");
  await page.keyboard.press("Control+k");
  const box = page.getByRole("combobox");
  await expect(box).toBeFocused();
  await box.fill("Schedule a meeting");
  await page.keyboard.press("Enter");
  await expect(h1(page)).toHaveText("Schedule a meeting");

  // HR's absence page links to the form with the person chosen.
  await asRole(page, /^HR manager/);
  await go(page, "#/absence/person/emp-020");
  const link = page.locator("[data-schedule-meeting]").first();
  await expect(link).toBeVisible();
  await link.click();
  await expect(h1(page)).toHaveText("Schedule a meeting");
  await expect(page.getByRole("button", { name: "Remove Nimal Perera" }))
    .toBeVisible();

  // IT may take part, and sees no pay anywhere on a meeting.
  await asRole(page, /^IT manager/);
  await go(page, "#/meetings");
  await expect(h1(page)).toHaveText("Meetings");
  await expect(page.locator("body")).not.toContainText(/AED\s*\d/);
  await go(page, "#/meetings/new");
  await expect(page.locator("body")).not.toContainText(/AED\s*\d/);

  // Hide amounts is untouched by the meetings.
  await asRole(page, /^HR manager/);
  await go(page, "#/meetings/MT-0001");
  await page.getByRole("button", { name: /Hide amounts/ }).first().click();
  await expect(h1(page)).toHaveText("Weekly team stand-up");
  await page.getByRole("button", { name: /Show amounts/ }).first().click();
});

test("Arabic: the list heading is Arabic and the page is right to left",
  async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one walk, desktop size");
    await page.goto("/#/meetings");
    await page.getByRole("button", { name: /العربية/ }).click();
    await expect(page.locator("html[lang=ar][dir=rtl]")).toHaveCount(1);
    await expect(h1(page)).toHaveText("الاجتماعات");
    await expect(page.locator("[data-new-meeting]"))
      .toHaveText("حدّد اجتماعاً");
    const wide = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      win: window.innerWidth }));
    expect(wide.doc).toBeLessThanOrEqual(wide.win + 1);
  });
