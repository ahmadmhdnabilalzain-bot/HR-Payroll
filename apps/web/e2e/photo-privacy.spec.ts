import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const enc = (s: string) => Array.from(s, (c) => c.charCodeAt(0));
const seg = (m: number, body: number[]) =>
  [0xff, m, (body.length + 2) >> 8, (body.length + 2) & 255, ...body];

/** A tiny JPEG with an EXIF block holding a GPS position. */
function jpegWithGps(): Buffer {
  const e = (tag: number, type: number, n: number, v: number[]) =>
    [tag >> 8, tag & 255, 0, type, 0, 0, 0, n, ...v];
  const tiff = [0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1,
    ...e(0x8825, 4, 1, [0, 0, 0, 26]),
    0, 0, 0, 0, 0, 1, ...e(0x0002, 5, 3, [0, 0, 0, 0]), 0, 0, 0, 0];
  return Buffer.from([0xff, 0xd8,
    ...seg(0xe0, [...enc("JFIF\0"), 1, 1, 0, 0, 1, 0, 1, 0, 0]),
    ...seg(0xe1, [...enc("Exif\0\0"), ...tiff]),
    ...seg(0xda, [1, 1, 0, 0, 63, 0]), 1, 2, 3, 0xff, 0xd9]);
}

test("photo-privacy-flow", async ({ page }) => {
  await page.goto("/#/photo-privacy");
  await expect(page.getByRole("heading", { level: 1,
    name: "Photo privacy" })).toBeVisible();
  await expect(page.getByText(
    "The result shows here once a picture is tried")).toBeVisible();
  await page.locator("#pp-file").setInputFiles({ name: "walk.jpg",
    mimeType: "image/jpeg", buffer: jpegWithGps() });
  await expect(page.getByText("Location found: yes, removed."))
    .toBeVisible();
  await expect(page.getByText(/Size before \d+ bytes, after \d+ bytes/)
    .first()).toBeVisible();
  await expect(page.getByText("1 tried, 1 with a location removed"))
    .toBeVisible();
  await page.getByRole("button", { name: "How is this worked out?" })
    .click();
  await expect(page.getByRole("dialog").getByText(/Removed: \d+ bytes/))
    .toBeVisible();
  await page.keyboard.press("Escape");
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
});
