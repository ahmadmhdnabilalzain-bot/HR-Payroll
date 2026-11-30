import assert from "node:assert/strict";
import { test } from "node:test";
import { hasViewportFitCover, hoverOnly, mouseHandlers }
  from "../apps/web/e2e/devices/css-scan.mjs";
import { DEVICES, ORIENTATIONS, ROLES, ROUTES, shapeKey }
  from "../apps/web/e2e/devices/matrix.mjs";
import { notMeasured } from "../apps/web/e2e/devices/run-matrix.mjs";
import { failuresOf, worst } from "../apps/web/e2e/devices/report.mjs";
import { plan, parseArgs } from "../apps/web/e2e/devices/run.mjs";

test("viewport-fit=cover is read from the viewport meta", () => {
  assert.ok(hasViewportFitCover('<meta name="viewport" ' +
    'content="width=device-width, viewport-fit=cover">'));
  assert.ok(!hasViewportFitCover('<meta name="viewport" content="a">'));
});

test("a hover-only reveal is found, a focus twin clears it", () => {
  const bad = ".row .act { opacity: 0; }\n.row:hover .act { opacity: 1; }";
  assert.equal(hoverOnly(bad, "x.css").length, 1, "descendant base");
  const flat = ".act { opacity: 0; }\n.act:hover { opacity: 1; }";
  assert.equal(hoverOnly(flat, "x.css").length, 1);
  const twin = flat + "\n.act:focus-visible { opacity: 1; }";
  assert.equal(hoverOnly(twin, "x.css").length, 0);
  const guarded = ".act { opacity: 0; }\n@media (hover: hover) {\n" +
    ".act:hover { opacity: 1; }\n}";
  assert.equal(hoverOnly(guarded, "x.css").length, 0);
  const restyle = ".b { color: red; }\n.b:hover { color: blue; }";
  assert.equal(hoverOnly(restyle, "x.css").length, 0);
});

test("mouse-only handlers are listed", () => {
  assert.equal(mouseHandlers("<a onMouseEnter={f}>", "a.tsx").length, 1);
  assert.equal(mouseHandlers("<a onClick={f}>", "a.tsx").length, 0);
});

test("the matrix names the devices, seats and routes asked for", () => {
  const names = DEVICES.map((d) => d.name);
  for (const n of ["iPhone 14", "iPhone 17 Pro Max", "Galaxy S22",
    "Galaxy S22+", "Galaxy S22 Ultra", "Galaxy S23", "Galaxy S24",
    "Galaxy S24 Ultra"]) assert.ok(names.includes(n), n);
  assert.deepEqual([...ROLES].sort(), ["employee", "gm", "hr", "it",
    "manager"]);
  assert.ok(ROUTES.length >= 11);
  assert.ok(DEVICES.filter((d) => d.family === "iphone")
    .every((d) => d.engine === "webkit"));
  assert.ok(DEVICES.filter((d) => d.family !== "iphone")
    .every((d) => d.engine === "chromium"));
  const s22 = DEVICES.find((d) => d.name === "Galaxy S22");
  assert.equal(shapeKey(s22, "portrait"), "chromiumx360x780x3");
  assert.equal(shapeKey(s22, "landscape"), "chromiumx780x360x3");
});

test("the plan runs a repeated shape once and keeps every name", () => {
  const { configs, sameAs } = plan(parseArgs([]));
  const keys = configs.filter((c) => c.lang === "en").map((c) =>
    shapeKey(c.device, c.orientation));
  assert.equal(new Set(keys).size, keys.length);
  assert.ok(sameAs["Galaxy S22"].includes("Galaxy S23"));
  const all = plan(parseArgs(["--all"])).configs
    .filter((c) => c.lang === "en");
  assert.equal(all.length, DEVICES.length * ORIENTATIONS.length);
  const ar = configs.filter((c) => c.lang === "ar");
  assert.deepEqual(ar.map((c) => c.device.name).sort(),
    ["Galaxy S22", "iPhone 14"]);
  assert.throws(() => parseArgs(["--nope"]));
});

test("a redirected or blank page is not measured as the route", () => {
  const ok = { boot: false, hash: "#/people", h1: "People",
    textLength: 900 };
  assert.equal(notMeasured("#/people", ok), null);
  assert.match(notMeasured("#/pay-run/review", ok), /redirected/);
  assert.match(notMeasured("#/people", { ...ok, boot: true }), /boot/);
  assert.match(notMeasured("#/people", { ...ok,
    h1: "This page is for HR" }), /guard page/);
  assert.match(notMeasured("#/people", { ...ok, h1: "", textLength: 3 }),
    /blank/);
});

const rec = (over = {}) => ({ device: "D", orientation: "portrait",
  lang: "en", role: "hr", route: "home", status: "ok", errors: [],
  m: { hscroll: { over: false }, cutoff: [], tap: [], inputFont: [],
    bars: [], amounts: [], state: { dir: "ltr" } }, ...over });

test("failures are read per check, and Arabic needs rtl", () => {
  assert.deepEqual(failuresOf(rec()), []);
  const bad = rec({ errors: ["console: boom"], m: { ...rec().m,
    tap: [{ sel: "button", box: [0, 0, 10, 10] }],
    bars: [{ sel: "nav", ok: false }] } });
  assert.deepEqual(failuresOf(bad).map((f) => f.check).sort(),
    ["console", "safeArea", "tap"]);
  const right = rec({ lang: "ar", m: { ...rec().m,
    state: { dir: "rtl" } } });
  assert.deepEqual(failuresOf(right), []);
  const wrong = rec({ lang: "ar" });
  assert.deepEqual(failuresOf(wrong).map((f) => f.check), ["rtl"]);
  assert.deepEqual(failuresOf(rec({ status: "n/a" })), []);
});

test("the worst offenders are the most repeated", () => {
  const one = { sel: "button.a", box: [0, 0, 1, 1] };
  const two = { sel: "button.b", box: [0, 0, 1, 1] };
  const a = rec({ m: { ...rec().m, tap: [one, two] } });
  const b = rec({ device: "E", m: { ...rec().m, tap: [one] } });
  const top = worst([a, b], 2);
  assert.equal(top[0].sel, "button.a");
  assert.equal(top[0].hits, 2);
  assert.equal(top[0].devices, 2);
});
