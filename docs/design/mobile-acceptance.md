# Mobile acceptance: the phone device matrix

The owner will not open a phone himself. This harness is the proof that
the app looks right on any phone from 2022 on: iPhone 14 and above,
Samsung Galaxy S22 and above. It is the acceptance gate for the UI
upgrade: the redesign is done on phones when `pnpm e2e:devices` exits 0
and a person has looked at the screenshots.

## Run it

```
pnpm --filter @payroll/web build          # the app, once
flock /tmp/claude-0/heavy.lock pnpm e2e:devices
```

It serves `dist/` with `vite preview` on port 4421 (a port of its own;
it refuses to start if something already answers there), runs one
browser at a time, stops the server at the end and exits 1 when any
check fails. Output goes to `/tmp/claude-0/ui/devices/`:

- `report.md` and `report.json`: counts per check per device, the 15
  worst offenders, the static findings, the routes that could not be
  measured
- `shots/<device>-<orientation>[-ar]/<seat>-<route>.png`: one viewport
  screenshot per route, at CSS-pixel scale (small files)
- `partial/<config>.json`: one file per finished config, so
  `--resume` continues a stopped run

Flags: `--devices="iPhone 14,Galaxy S22"`, `--orient=portrait`,
`--roles=hr,employee`, `--all` (also repeat identical sizes),
`--resume`, `--no-fail` (report only, used for baselines),
`--out=DIR`, `--build`, `--list`.

`pnpm e2e:shard devices` runs the harness's own tests (see the end), not
the matrix.

## Devices

WebKit (the Safari engine) for iPhones, Chromium with an Android Chrome
user agent for Samsung and Pixel. Both orientations. A device whose
engine, viewport and pixel ratio repeat an earlier one is measured once
and the report names the devices that share the measurement (use `--all`
to measure each).

| Family | Devices |
|---|---|
| iPhone (WebKit) | 14, 14 Plus, 14 Pro, 14 Pro Max, 15, 15 Pro Max, 16, 16 Pro Max, 17, 17 Pro Max |
| Galaxy (Chromium, custom descriptors) | S22 360x780 @3, S22+ 384x854 @3, S22 Ultra 412x915 @3.5, S23 360x780, S24, S24 Ultra 412x915 |
| Pixel (Chromium) | 7, 8 |

Seats: employee, hr, gm, it, manager. Arabic (saved language `ar`, which
sets `dir=rtl` before the first paint) runs on iPhone 14 and Galaxy S22,
portrait, for every seat.

Routes (11): Home, pay run review, people list, a person profile,
time or clock, leave, payslip, setup home, reports, the command
palette open, and a dialog (the person menu). A route a seat cannot
reach (the app redirects), a blank page, or the boot-failure screen is
recorded as `n/a` with the reason and is never measured as if it were
the route.

## Checks

1. No horizontal page scroll: `scrollWidth <= innerWidth`.
2. Nothing cut off at an edge: any visible element whose box passes the
   left or right edge, outside a scroll container that is itself on
   screen. The left edge counts too (right-to-left).
3. Tap targets 44 x 44 CSS px for every visible interactive element,
   counted when in the viewport (the whole page is kept as extra data).
   Inline links in running text are exempt. An element smaller than 44
   passes when a hit test at the corners of a 44 px square around its
   centre still lands on it (padding, `::after` hit areas, a wrapping
   label for a checkbox).
4. Form fields (inputs, selects, textareas) at 16 px or more, so iOS does
   not zoom on focus.
5. Fixed bottom bars use `env(safe-area-inset-bottom)`. An emulated
   device reports an inset of 0, so this reads the stylesheet rules that
   apply (media and supports conditions included) for every fixed or
   sticky bar flush with the bottom edge. Also `viewport-fit=cover` in
   `index.html` and in `dist/index.html`.
6. No console errors and no uncaught page errors on any route.
7. AED amounts fully visible: not clipped or ellipsised by an ancestor,
   not off screen, not split across lines, and (on ordinary routes) not
   covered by another element such as a floating button.
8. Arabic: `dir=rtl`, no overflow, on the Arabic configs.
9. Nothing depends on `:hover`: a static scan of every CSS file for a
   `:hover` rule outside `@media (hover: hover)` that shows what its base
   rule hides, with no focus or touch fallback; plus a list of JS
   `onMouseEnter` and `mouseover` handlers. The report also records
   whether each engine reports `(hover: none)`.
10. A screenshot of every measured route (path above).

The command palette is opened by tapping the search button when it is
visible; the report counts how it was opened (`touch` or `keyboard`).

## Keeping the harness honest

`e2e/devices.spec.ts` (the `devices` shard, desktop project) feeds the
probe pages with a known answer: a wide bar, a 20 px button, a button
with a padded `::after`, a checkbox in a label, an inline link, a small
and a fine input, a bar with and without the safe-area padding, a
clipped amount, a right-to-left element cut off on the left. Each check
must flag the broken part and pass the sound one. It then walks Home and
the palette on an iPhone 14 against the build. `scripts/devices.test.mjs`
(`pnpm lines:test`) tests the pure parts: the :hover scan, the plan, the
n/a rule and the report maths.

## Limits

- Emulation is not a device: no real notch, home indicator or on-screen
  keyboard. Safe-area use is verified from the CSS, not rendered.
- Viewport sizes are the descriptors' (Safari and Chrome toolbars
  excluded for iPhones; Galaxy sizes as specified by the owner).
- The checks find boxes and rules, not taste. Read the screenshots too.
