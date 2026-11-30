# Brief for UX review sub-agents (review only)

You are one reviewer in a hard, expert visual review of MubinFlow (HR,
payroll, finance and operations web app for UAE companies), judged the
way a design director from a top enterprise software company would
(Oracle/SAP/Workday polish, but modern and calm). Be specific and
honest, not diplomatic: say what looks amateur. Evidence for every
finding: screenshot path + route + role + viewport.

HARD RULES
- REVIEW ONLY. Never edit anything under apps/ or packages/. Never
  commit, push, open a pull request, deploy or touch Render/GitHub.
- Write only inside /home/user/HR-Payroll/docs/ux-review/ (your shots
  folder and your findings file). Throwaway scripts go in
  docs/ux-review/tools/tmp-<yourname>/ .
- The app is already built and served at http://localhost:4317 (vite
  preview). Do NOT rebuild, do NOT start another server, do NOT run
  `playwright install`. One Chromium at a time; close it when done.
- Never wait for anyone: take the conservative default, note it, go on.

THE APP
- Hash routes (`#/crm/pipeline`). Source: apps/web/src (React 19, CSS
  modules). Tokens: apps/web/src/theme/tokens.css, motion.css,
  shell-motion.css, base.css. Shared UI: apps/web/src/ui, shell in
  apps/web/src/shell, nav registry apps/web/src/nav.
- Roles (localStorage `signedIn`): hr (Fatima Al Ketbi), gm (Khalid Al
  Nuaimi), manager (Arjun Menon), employee (Jose Reyes), it.
- Design rules the product claims: type tokens ONLY 12/13/15/17/22/28/56
  px; ink/paper/grey with ONE warm accent; 44 px tap targets; motion
  fail-open via ui/safeAnimate.ts with a reduced-motion path.
- Demo script (the path a salesperson walks):
  `git show origin/claude/deal-kit:docs/sales/01-demo-script-20min.md`
  and gaps in `.../05-demo-gaps.md` (run from /home/user/HR-Payroll).

THE HARNESS (run from /home/user/HR-Payroll/apps/web)
  node ../../docs/ux-review/tools/shoot.mjs --role hr --vp desktop \
    --out ../../docs/ux-review/shots/<yourname> \
    --routes '#/crm,#/crm/pipeline,name=#/some/route' \
    --metrics ../../docs/ux-review/tools/metrics/<yourname>-hr-desktop.json
  Options: --vp desktop(1440x900)|laptop(1280x720)|phone(390x844);
  --state ../../docs/ux-review/tools/state-signed.json (story AFTER the
  bank details are fixed and the General manager signed off October pay,
  with Insights demo data loaded: use it for Finance/Reports/Insights
  screens; omit it for the fresh story); --full (full-page shot);
  --theme dark|sunlit|oled; --reduced (prefers-reduced-motion);
  --noshot (metrics only); --wait ms (default 700; use 1000 if the
  machine is busy). Files are named <route-slug>--<role>-<vp>.jpg.
  It prints per route: title, OVERFLOW (page wider than viewport),
  font:<px> (computed sizes outside the tokens), tap<44 count, h1 count;
  the metrics JSON has details (badFonts samples, smallSample, wide,
  scrollers = sideways-scrolling strips, h1/th/td/btn computed styles,
  card radii and paddings, empty-state text).
- For interactions (drawers, menus, search palette, clicking through a
  flow, role switching inside the page) write your own small Playwright
  script: copy the launch/init pattern from shoot.mjs or prep-state.mjs
  (createRequire(process.cwd()+"/") then require("@playwright/test")).
  Switch role in-page: click button /^Signed in as/ then the
  menuitemradio with the role name. JPEG quality about 58,
  deviceScaleFactor 1.
- LOOK at your screenshots with the Read tool (it shows images). Judge
  what you SEE, then confirm causes in the CSS/TSX source and name the
  file. Do not report a problem you have not seen in a shot or measured.
- Route lists: docs/ux-review/tools/routes-by-group.json (keys finance,
  crm, purchase, hiring, insights, setup, hrpay) and
  routes-by-seat.json.

SCREENSHOT BUDGET
- Keep YOUR shots folder under 6 MB (about 70 JPEGs). Shoot every main
  screen of your area at desktop; laptop and phone for the demo-path
  screens and for anything that looks risky. Delete shots you do not
  cite. Check with `du -sh`.

WHAT TO JUDGE (cite evidence for each)
1. Visual hierarchy and typography; any size outside the tokens.
2. Spacing, alignment, grid consistency, density, card and table
   design, empty and loading states.
3. Navigation and findability inside your area (tab strips, crumbs,
   how one gets there from the rail and from search).
4. Animation and transitions seen in your area.
5. Phone layout: overflow, tap targets under 44 px, sticky bars.
6. Colour and contrast; anything off the ink/paper/grey + one accent.
7. Consistency with the rest of the product: does this screen look
   like the HR Home (`#/` as hr, the best-finished screen) or like a
   different product? Name the exact differences (page header, tab
   style, card style, table style, buttons, status marks, link style).
8. First impression: what a company owner thinks in the first three
   seconds on this screen.

OUTPUT: write /home/user/HR-Payroll/docs/ux-review/findings/<yourname>.md
- A 5 to 10 line verdict for your area (blunt).
- A findings table, one row per finding, columns:
  local id | severity A/B/C (A = embarrasses in a demo or breaks use,
  B = clearly lowers perceived quality, C = polish) | effort S/M/L |
  route | role | viewport | screenshot path (repo-relative,
  docs/ux-review/shots/...) | what is wrong (concrete, measured where
  possible) | the exact fix (values, tokens, component to reuse) |
  likely file or component (real path you checked exists).
- "Design-system notes": the page-header, card, table, button,
  empty-state, tab and status patterns you actually saw in your area,
  with the computed values (padding, radius, font size/weight), so the
  lead can compare modules.
- "Demo-path quick wins": fixes on the demo-script screens of your area
  that a developer can do in under an hour each.
Aim for 15 to 35 solid findings; no filler, no duplicates. Your final
message to the lead: the findings file path, the number of shots and
folder size, and your five worst findings in one line each.
