/**
 * The phone matrix: which devices, orientations, seats and routes the
 * device check walks, and the limits it holds them to. Plain data, so
 * the unit test (scripts/devices.test.mjs) and the report read it too.
 */
import { devices } from "@playwright/test";

/** Limits the checks hold the page to (CSS px). */
export const LIMITS = { tap: 44, inputFont: 16, slack: 1 };

const ANDROID_UA = (model, v) => devices["Galaxy S24"].userAgent
  .replace(/Android [\d.]+; [^)]+\)/, `Android ${v}; ${model})`);

/** A Galaxy phone Playwright has no descriptor for (Chromium only). */
const galaxy = (name, model, android, w, h, dpr) => ({
  name, engine: "chromium", family: "samsung",
  opts: { userAgent: ANDROID_UA(model, android),
    viewport: { width: w, height: h }, screen: { width: w, height: h },
    deviceScaleFactor: dpr, isMobile: true, hasTouch: true },
});

const named = (name, engine, family) => ({ name, engine, family,
  opts: devices[name] });

const iphone = (name) => named(name, "webkit", "iphone");

/** Every device the owner named, oldest first (2022 on). */
export const DEVICES = [
  iphone("iPhone 14"), iphone("iPhone 14 Plus"), iphone("iPhone 14 Pro"),
  iphone("iPhone 14 Pro Max"), iphone("iPhone 15"),
  iphone("iPhone 15 Pro Max"), iphone("iPhone 16"),
  iphone("iPhone 16 Pro Max"), iphone("iPhone 17"),
  iphone("iPhone 17 Pro Max"),
  galaxy("Galaxy S22", "SM-S901B", "12", 360, 780, 3),
  galaxy("Galaxy S22+", "SM-S906B", "12", 384, 854, 3),
  galaxy("Galaxy S22 Ultra", "SM-S908B", "12", 412, 915, 3.5),
  galaxy("Galaxy S23", "SM-S911B", "13", 360, 780, 3),
  named("Galaxy S24", "chromium", "samsung"),
  galaxy("Galaxy S24 Ultra", "SM-S928B", "14", 412, 915, 3.5),
  named("Pixel 7", "chromium", "pixel"),
  named("Pixel 8", "chromium", "pixel"),
];

/** The options of a device in an orientation (landscape swaps sides). */
export function deviceOptions(device, orientation) {
  const land = devices[`${device.name} landscape`];
  if (orientation === "portrait") return device.opts;
  if (land !== undefined) return land;
  const { viewport: v, screen: s } = device.opts;
  return { ...device.opts,
    viewport: { width: v.height, height: v.width },
    screen: { width: s.height, height: s.width } };
}

/** Two devices measure the same page when this key is equal. */
export function shapeKey(device, orientation) {
  const o = deviceOptions(device, orientation);
  return [device.engine, o.viewport.width, o.viewport.height,
    o.deviceScaleFactor].join("x");
}

export const ORIENTATIONS = ["portrait", "landscape"];
export const ROLES = ["employee", "hr", "gm", "it", "manager"];

/** Arabic is checked on these two, in portrait (owner brief 8). */
export const ARABIC_ON = ["iPhone 14", "Galaxy S22"];

const bySeat = (a, b) => ({ employee: a, manager: a, hr: b, gm: b, it: b });

/**
 * The key routes. A role-specific hash where the seats differ; `how`
 * says what to do after landing: nothing, open the command palette, or
 * open a dialog. `n/a` is recorded (not failed) when a guard sends the
 * seat elsewhere.
 */
export const ROUTES = [
  { id: "home", hash: () => "#/home" },
  { id: "pay-run-review", hash: () => "#/pay-run/review" },
  { id: "people-list", hash: () => "#/people" },
  { id: "person-profile", hash: () => "#/people/emp-001" },
  { id: "time-clock", hash: (r) => bySeat("#/me/clock",
    "#/time-off")[r] },
  { id: "leave-request", hash: (r) => ({ employee: "#/me/leave",
    manager: "#/me/leave", hr: "#/time-off/more/leave-for",
    gm: "#/reports/leave", it: "#/setup/rules/leave" })[r] },
  { id: "payslip", hash: (r) => bySeat("#/me/payslips",
    "#/people/emp-001/payslip")[r] },
  { id: "setup-home", hash: () => "#/s/setup" },
  { id: "reports", hash: () => "#/reports/summary" },
  { id: "palette", hash: () => "#/home", how: "palette" },
  { id: "dialog", hash: () => "#/home", how: "dialog" },
];

/** The checks, in the order the owner listed them. */
export const CHECKS = [
  ["hscroll", "no horizontal page scroll"],
  ["cutoff", "nothing cut off at the edge"],
  ["tap", "tap targets 44 x 44"],
  ["inputFont", "form inputs 16 px or more"],
  ["safeArea", "fixed bottom bars clear of the home indicator"],
  ["console", "no console or page errors"],
  ["amounts", "AED amounts fully visible"],
  ["rtl", "Arabic layout (rtl, no overflow)"],
  ["hover", "nothing depends on :hover"],
];
