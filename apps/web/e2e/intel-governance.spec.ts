import { expect, test, type Page } from "@playwright/test";

/**
 * Intelligence and governance (docs/specs/2026-11-29-intel-governance.md):
 * payroll checks, step-up approval, site passport, case binder, approval
 * speed, routing, law watch and the settings. Every flow is a demo scene.
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

const FINDING = "#/item/gov/f.shared-iban.emp-020.emp-025";

test("HR sees five payroll checks, settles one with a reason, takes it back",
  async ({ page }) => {
    await page.goto("/#/intel/fraud");
    await expect(page.getByRole("heading", { level: 1,
      name: "Payroll checks" })).toBeVisible();
    await expect(page.locator("ul li h3 a")).toHaveCount(5);
    await expect(page.getByText("Needs checking").first()).toBeVisible();
    await page.getByRole("link", { name: "Two people are paid to one " +
      "account" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Two people " +
      "are paid to one account" })).toBeVisible();
    // No reason, no close.
    await page.getByRole("button", { name: "Settle with this reason" })
      .click();
    await expect(page.getByText(/Pick the reason first/)).toBeVisible();
    await page.getByLabel("Checked: there is an ordinary reason").check();
    await page.getByRole("button", { name: "Settle with this reason" })
      .click();
    await expect(page.getByText("Settled: Checked: there is an ordinary " +
      "reason.")).toBeVisible();
    // The trail line names nobody.
    await expect(page.getByText(/settled a payroll check/).first())
      .toBeVisible();
    await expect(page.getByText("Nimal Perera")).toHaveCount(1);
    await page.getByRole("button", { name: "Take it back" }).click();
    await expect(page.getByRole("button", { name: "Settle with this " +
      "reason" })).toBeVisible();
  });

test("the checks change no headline and not HR's four waiting items",
  async ({ page }) => {
    await page.goto("/#/intel/fraud");
    await go(page, "#/");
    await expect(page.getByText("933,730.94").first()).toBeVisible();
    await expect(page.getByText(/Waiting for a decision.*4|4.*Waiting for/s)
      .first()).toBeVisible();
  });

test("an employee, a manager and IT cannot open a check by link",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    for (const role of [/Employee/, /Team manager/, /IT manager/]) {
      await asRole(page, role);
      await go(page, FINDING);
      await expect(page.getByRole("heading", { name: "Item not available" }))
        .toBeVisible();
      for (const path of ["fraud", "binder", "step-up", "latency",
        "routing", "law", "settings"]) {
        await go(page, `#/intel/${path}`);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expect(page.getByRole("heading", { name: "Payroll checks" }))
          .toHaveCount(0);
        await expect(page.getByRole("heading", { name: "Open a case" }))
          .toHaveCount(0);
        await expect(page.getByRole("heading", { name: "Requests" }))
          .toHaveCount(0);
        await expect(page.getByRole("heading", { name: "Numbers" }))
          .toHaveCount(0);
      }
    }
  });

test("step-up: maker cannot sign, the checker needs the second device",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/#/intel/step-up");
    const form = page.getByRole("form", { name: "New step-up request" });
    await form.getByLabel("Who is it for").selectOption({ label: "Sara " +
      "Haddad" });
    await form.getByRole("button", { name: "Fill a sample account" }).click();
    await form.getByLabel("Reason").fill("The employee changed bank.");
    await form.getByRole("button", { name: "Raise the request" }).click();
    await expect(page.getByText("Request raised. The other approver is " +
      "next.")).toBeVisible();
    // The maker has no Sign off.
    await expect(page.getByRole("button", { name: "Sign off" }))
      .toHaveCount(0);
    await expect(page.getByText(/Nobody signs their own request/))
      .toBeVisible();
    await asRole(page, /General manager/);
    await go(page, "#/intel/step-up");
    await page.getByRole("button", { name: "Sign off" }).click();
    const sheet = page.getByRole("form", { name: "Second device " +
      "confirmation" });
    await expect(sheet).toBeVisible();
    await sheet.getByLabel("Type the code from your phone").fill("000000");
    await sheet.getByRole("button", { name: "Confirm" }).click();
    await expect(page.getByText("That code does not match.")).toBeVisible();
    const code = (await page.getByTestId("device-code").innerText())
      .replace(/\s+/g, "");
    await sheet.getByLabel("Type the code from your phone").fill(code);
    await sheet.getByRole("button", { name: "Confirm" }).click();
    // Pay day is three days off: it applies from the next run.
    await expect(page.getByText(/Applies from 30 November 2026/))
      .toBeVisible();
    await expect(page.getByText(/applies from the next run/)).toBeVisible();
  });

test("step-up: a request from a phone call is flagged", async ({ page }) => {
  await page.goto("/#/intel/step-up");
  const form = page.getByRole("form", { name: "New step-up request" });
  await form.getByLabel("What is it").selectOption("off-cycle");
  await form.getByLabel("Who is it for").selectOption({ label: "Sara " +
    "Haddad" });
  await form.getByLabel("Amount (whole dirhams)").fill("5000");
  await form.getByLabel("A phone call or voice note asked for it").check();
  await expect(page.getByText(/not an approval, however urgent/).first())
    .toBeVisible();
  await form.getByLabel("Reason").fill("The GM called and asked.");
  await form.getByRole("button", { name: "Raise the request" }).click();
  await expect(page.getByText("The instruction came from outside the app.")
    .first()).toBeVisible();
});

test("passport: off for the bank, on for an SME, blocked cannot be sent",
  async ({ page }) => {
    await page.goto("/#/intel/passport");
    await expect(page.getByRole("heading", { level: 1,
      name: "Not switched on" })).toBeVisible();
    await page.goto("/?sector=sme#/intel/passport/site-a");
    await expect(page.getByRole("heading", { level: 1,
      name: "North plant" })).toBeVisible();
    const blocked = page.locator("li", { hasText: "Nimal Perera" });
    await expect(blocked.getByText("Not cleared")).toBeVisible();
    await expect(blocked.getByRole("button", { name: /Dispatch/ }))
      .toHaveCount(0);
    const warned = page.locator("li", { hasText: "Jose Reyes" });
    await expect(warned.getByRole("button", { name: /Dispatch/ }))
      .toBeDisabled();
    await warned.getByLabel("I have read the warning").check();
    await warned.getByRole("button", { name: /Dispatch/ }).click();
    await expect(warned.getByText(/Dispatched on/)).toBeVisible();
    await warned.getByRole("button", { name: "Take it back" }).click();
    await expect(warned.getByText(/Dispatched on/)).toHaveCount(0);
  });

test("binder: no case, no dossier; bank has no salary file, SME has",
  async ({ page: first }) => {
    let page = first;
    await page.goto("/#/intel/binder/emp-008");
    await expect(page.getByRole("heading", { name: "Open a case" }))
      .toBeVisible();
    await expect(page.getByText("Warnings")).toHaveCount(0);
    const open = async (): Promise<void> => {
      const form = page.getByRole("form", { name: "Open a case" });
      await form.getByRole("button", { name: "Open the case" }).click();
      await expect(page.getByText("Pick the reason for opening this " +
        "case.")).toBeVisible();
      await form.getByLabel("Reason").selectOption({ label: "A " +
        "disciplinary process is open" });
      await form.getByLabel("A line on the case").fill("Second warning.");
      await form.getByRole("button", { name: "Open the case" }).click();
      await page.getByRole("button", { name: "Compile the binder" })
        .click();
    };
    await open();
    await expect(page.getByRole("heading", { name: "Warnings" }))
      .toBeVisible();
    await expect(page.getByText(/^Code VB-/)).toBeVisible();
    await expect(page.getByText("Salary file")).toHaveCount(0);
    await expect(page.getByText(/Case opened by Fatima Al Ketbi/))
      .toBeVisible();
    await expect(page.getByText(/makes no claim about whether it would be/)
      .first()).toBeVisible();
    // The story is kept per tab (a reload keeps the open case): the SME
    // company starts in a fresh tab.
    page = await first.context().newPage();
    await page.goto("/?sector=sme#/intel/binder/emp-008");
    await open();
    await expect(page.getByText("Salary file").first()).toBeVisible();
  });

test("binder: a real tenant has it off", async ({ page }) => {
  await page.goto("/?tenant=real#/intel/binder");
  await expect(page.getByRole("heading", { level: 1,
    name: "Not switched on" })).toBeVisible();
});

test("latency hides small groups and the totals that would give them away",
  async ({ page }) => {
    await page.goto("/#/intel/latency");
    await expect(page.getByRole("heading", { level: 1,
      name: "Approval speed" })).toBeVisible();
    await expect(page.getByText(/Fewer than 5/).first()).toBeVisible();
    await expect(page.getByText("Not shown").first()).toBeVisible();
    await page.getByRole("button", { name: "By approver role" }).click();
    await expect(page.getByRole("rowheader", { name: "General manager" }))
      .toBeVisible();
    // Nobody is named.
    await expect(page.getByText("Khalid Al Nuaimi")).toHaveCount(0);
  });

test("the minimum group is a setting and moves the cells", async ({ page }) => {
  await page.goto("/#/intel/governance-settings");
  const box = page.getByLabel(/Smallest group shown/);
  await box.fill("2");
  await page.locator("li", { has: box }).getByRole("button",
    { name: "Save" }).click();
  await go(page, "#/intel/latency");
  await expect(page.getByText("Smallest group shown")).toBeVisible();
  await expect(page.getByText(/Fewer than 2/).first()).toBeVisible();
});

test("routing: apply a reroute and undo it; a proposal is confirmed",
  async ({ page }) => {
    await page.goto("/#/intel/routing");
    await expect(page.getByRole("heading", { level: 1,
      name: "Approval routing" })).toBeVisible();
    const time = page.locator("li", { hasText: "Time off" }).first();
    await time.getByRole("button", { name: /Route to/ }).click();
    await expect(time.getByText(/Rerouted on/)).toBeVisible();
    await time.getByRole("button", { name: "Undo" }).click();
    await expect(time.getByText(/Rerouted on/)).toHaveCount(0);
    // The stand-in would merge two levels: a proposal, not a reroute.
    const exp = page.locator("li", { hasText: "Expense claim" }).first();
    await expect(exp.getByText(/merge two required levels/)).toBeVisible();
    await exp.getByRole("button", { name: "Confirm the proposal" }).click();
    await expect(exp.getByText(/asked to name a stand-in/)).toBeVisible();
    await expect(page.getByText(/Waiting for a decision/)).toHaveCount(0);
  });

test("law watch: a quote is required, the redline shows, a second person " +
  "signs", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/#/intel/law");
  await page.getByRole("button", { name: "Check now" }).first().click();
  await expect(page.getByText(/Nothing was fetched/).first()).toBeVisible();
  const form = page.getByRole("form", { name: "Add a change note" });
  await form.getByLabel("Title of the change").fill("Annual leave change");
  await form.getByLabel("Link to the official page")
    .fill("https://uaelegislation.gov.ae/en/legislations/1541");
  await form.getByLabel("Date it was published").fill("2026-10-01");
  await form.getByLabel("Policy").selectOption({ label: "Leave policy" });
  await form.getByRole("button", { name: "Draft the redline" }).click();
  await expect(page.getByText(/Paste the source's own words/)).toBeVisible();
  await form.getByLabel(/The source's own words/).fill("An employee is " +
    "entitled to thirty calendar days of annual leave each year.");
  await form.getByLabel("Section").selectOption({ index: 1 });
  const area = form.getByLabel(/New wording/);
  const old = await area.inputValue();
  await area.fill(`${old} Reviewed every year.`);
  await form.getByRole("button", { name: "Draft the redline" }).click();
  const red = page.getByTestId("redline");
  await expect(red.locator("ins").first()).toBeVisible();
  await expect(page.getByText(/nobody signs their own draft/i)).toBeVisible();
  await asRole(page, /General manager/);
  await go(page, "#/intel/law");
  await page.getByRole("button", { name: "Sign off" }).click();
  await expect(page.getByText("Signed off: publish by hand")).toBeVisible();
  await expect(page.getByText(/The stored policy is unchanged/)).toBeVisible();
});
