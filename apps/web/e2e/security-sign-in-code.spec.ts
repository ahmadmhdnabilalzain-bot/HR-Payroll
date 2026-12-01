import { expect, test, type Page } from "@playwright/test";

/*
 * Setup, Security, mobile code at sign-in (IT), then the sign-in screen.
 * The demo SMS step ticks once a second; the clock is Playwright's, so
 * the resend wait (30 s) and the code life (300 s) run on runFor, not on
 * real time. Runs on desktop and phone.
 */

const codeShown = async (page: Page): Promise<string> => {
  const text = await page.getByText(/^Code for /).textContent();
  const digits = /(\d{6})$/.exec(text ?? "")?.[1];
  if (digits === undefined) throw new Error("no demo code shown");
  return digits;
};

test("IT: mobile code: wrong code, resend wait, expiry, resend", async ({
  page,
}) => {
  await page.clock.install();
  await page.addInitScript(() => {
    try { localStorage.setItem("signedIn", "it"); } catch { /* ignore */ }
  });
  await page.goto("/#/setup/security/sign-in-code");
  const sw = page.getByRole("switch", { name: "Ask for a mobile code at " +
    "sign-in" });
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", "true");

  /* Sign out to the sign-in screen; the switch makes a code step. */
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { level: 1,
    name: "Sign in to Zarqan Demo Bank" })).toBeVisible();
  await page.getByRole("button", { name: /Sign in as/ }).first().click();
  await expect(page.getByRole("heading", { name: "Enter the code we " +
    "send to your phone" })).toBeVisible();

  /* Send a code: the demo panel shows it (nothing is sent). */
  await page.getByRole("button", { name: "Send code", exact: true }).click();
  const code = await codeShown(page);

  /* A wrong code counts down the tries. */
  const wrong = String((Number(code) + 1) % 1_000_000).padStart(6, "0");
  for (let i = 0; i < 6; i++) {
    await page.getByLabel(`Digit ${i + 1} of six`).fill(wrong.charAt(i));
  }
  await page.getByRole("button", { name: "Check code", exact: true })
    .click();
  await expect(page.getByText("That code is not right. 4 tries left."))
    .toBeVisible();

  /* The resend wait is shown, and the button is off until it is over. */
  const resend = page.getByRole("button", { name: /^Send a new code/ });
  await expect(page.getByRole("button", { name: "Send a new code in 30 s" }))
    .toBeDisabled();
  await page.clock.runFor(31_000);
  await expect(page.getByRole("button", { name: "Send a new code",
    exact: true })).toBeEnabled();

  /* Resend once the wait is over: a new code is sent. */
  await resend.click();
  await expect(page.getByText(/^Code sent to /)).toBeVisible();
  await codeShown(page);

  /* The code's life (five minutes) runs out on the clock. */
  await page.clock.runFor(300_000);
  await expect(page.getByText("This code has expired. Send a new one."))
    .toBeVisible();
});
