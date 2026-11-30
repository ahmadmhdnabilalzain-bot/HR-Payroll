# Concept D: Ledger console (the hybrid, LEDGER 24cq and 24cr)

Files: `tokens.css` (4 themes + density), `ui.css`, `motion.js` (prefs, roll, working button, reduced motion), `shell.js` (rail, tabs, drawer, command surface, index sheet), `build.mjs` (writes the pages), `contrast.py`, `shoot.cjs`, `record.cjs`. Pages take `?theme=light|dark|sunlit|oled`, `&hide=1`, `&density=compact`, `&motion=reduce`, `&rail=folded`, `&open=cmd:text|index:people|drawer:why|drawer:hist`. Shots in `shots/` (1440 and 360, Paper and Ink for all pages; Sunlit and OLED for home-hr). Clips in `video/` (webm, 6 to 11 s, under 1 MB each, a dot marks the pointer).

## The combined idea
Ink typography and hairline rules (A) on a short rail with tabs, a command surface and a history drawer (B), under a "where am I" header and a five-step pay-run spine (C). The product answers three questions in the same place on every screen: where am I (breadcrumb, title, state), what is the one next step (one ink button), and where did this number come from (drawer). Nothing is a card; structure is a 2px ink rule opening each section and 1px grey rules between rows. Motion confirms every touch and never hides a figure.

## Conflicts resolved, and why
- **Rail or top words?** The rail replaces the six-word top bar on desktop. A single wayfinding system is cheaper to learn than two; the rail holds 7 entries (HR) or 5 (employee) plus 2 footer controls (All pages, Fold), icons when folded (64px), hidden on phone. Top bar keeps only: command field, language, theme, Hide amounts, person. Phone: 5-item bottom bar (Home, Inbox, People, Pay, More); More opens the index sheet, which carries a section switcher so Time, Reports and Setup stay reachable. The rail departs from the 26 Nov "no long side menu" rule; 7 short rows with no tree is the accepted reading (24cq). Owner can overrule.
- **Where do pins, recents and the long tail go?** Not in the rail (it would exceed 7). Each rail row reveals an index button on hover/focus; "All pages" opens A's section index sheet: groups with live counts plus Pinned, Recent, Saved views. All seven sections have content now (C's weakness: only two did).
- **Primary button placement.** Home and Pay put it beside the figure being decided (Fitts, distance to the number). List and record pages put it at the end of the header. One ink fill per screen.
- **Tabs vs one-page flow.** Tabs hold open records (Home, a pay run, a person); the pay run itself stays a focus page with its spine, not a modal tunnel.
- **Numerals.** System sans with `tnum` and `lnum`, zero not slashed (B's mono looked technical). Decimals set quiet grey, AED in grey, thin gap.

## Navigation model
Rail (7) > section index sheet (groups, counts, pinned/recent/saved) > page header (breadcrumb segments are links) > tabs for records. Command surface (field, ⌘K or /): grouped Answer, Jump to, Do, People; the right pane previews the answer with its source before anything opens; prefixes `>` `@` `?`. G then a letter jumps to a space. Hide amounts masks every figure, chart label, sparkline and the chart line itself; the figure keeps a stable bullet width.

## Button and motion system (all live in buttons-and-motion-sheet)
Primary (ink fill, verb plus object, arrow), secondary (1px outline), quiet (underline that thickens), destructive-with-word (outline, second click arms it), icon (named), split, segmented, switch, key chip, disabled (dashed plus a reason beside it), focus (2px ring with paper gap, 3px Sunlit). Sizes 52/44/32; phone 48/40.
- Hover 120 ms: lift 1px, ink shifts, hard 2px underside, arrow moves 3px (mirrors in RTL). Press 80 ms: settles 1px, scale .992.
- Working: label crossfades to its working word ("Signing off…"), width held, thin line runs along the foot, `aria-busy`, live-region text. Done: tick draws, label settles 200 ms. No spinner, no confetti.
- Rows: tone plus the hairline widens to full bleed, kind label crossfades to the action ("Decide" + key). Always visible on touch.
- Tabs open (width grows 200 ms) and close; rail fold 200 ms; drawer slides 240 ms and docks (content reflows) on the workspace; command surface rises 8px and results stagger 20 ms; index groups stagger 20 ms; hero figure digits roll 240 ms, 18 ms apart; route: 90 ms out, 160 ms in plus a thin top line; skeletons are shaped like the Today board and pulse softly.
- Reduced motion (OS setting or `Reduce motion` switch): durations go to zero, the working word and a static 40% line still show, state is never lost. Prototype uses WAAPI/CSS; product maps the same numbers to GSAP timelines in `matchMedia`.

## What came from where
A: ink type, rules, 56px light figure with quiet decimals, button system, index sheet with pinned/recent/saved, folio line (here the breadcrumb line, each segment a link; the footer only carries data date and density). B: rail, tabs, list+record+drawer, command surface with answer preview, density, key chips. C: spine with a word under each step, where-am-I header, phone everyday-jobs grid, one next step, sticky "Your next step" panel with an acknowledgement box. New: the Today board (Waiting for a decision / Fix / Coming up, ruled columns plus a four-fact strip), screen words Sign off, Decide, Fix, "payment account", "the file".

## Versus Bayzat, Keka, ZenHR, Zoho
They lead with a feed or a KPI card strip, one saturated brand colour and an icon rail without answers. D leads with one figure, one action and its provenance; the number opens its own derivation (drawer); the command surface answers before it navigates; ink-on-paper reads private-bank tooling; product-level mirrored Arabic Home is shown (they show marketing pages only). Motion is tactile and quiet, not decorative.

## Build plan (React, CSS modules, GSAP), ordered slices
1. `apps/web/src/theme`: merge tokens (add `--tone`, `--tone-2`, `--ink-hover`, `--ink-press`, `--rule-w`, motion durations; `--nums`); contrast script in CI. 1 day.
2. `apps/web/src/ui`: Button family (press, working, done) with `useWorkingButton`; `Rolling.tsx` already rolls figures (add the mask-width rule); focus ring; `Mark`. 3 days.
3. `src/ui/templates`: Row (reveal, bleed hairline), Section rule, Skeleton set, Empty states, Spine, Drawer (focus trap, Esc, URL param). 1.5 weeks.
4. `src/shell`: grid, rail (fold, remembered per person), tabs store (route per record), top bar reduction, phone bottom bar. 2 weeks.
5. `src/nav`: section index sheet (data from the existing nav map, counts, pins), command surface (extend Cmd K: groups, preview, stagger). 1.5 weeks.
6. `src/home`: Today board and hero; people workspace on the list template; pay-run sign-off page. 2 weeks.
7. Arabic pass and the 297-screen migration by template. Route cross-fade via the existing `routeMotion.ts`.

## Risks and honest limits
- Rail contradicts a standing rule; the index sheet adds a click for the long tail (offset by ⌘K and pins).
- Monochrome plus word-marks can read flat; relies on spacing discipline and the 56px figure.
- Critique pass (impeccable, design-review, unslop, avoid-ai-design, emil-design-eng lenses, run after the first two iterations) changed: figures masked in command preview and drawer text, all type on tokens, logical paddings, 24px tab close target, focusable switches, keyboard-opened command surface skips motion (Emil: no animation on keyboard actions; pointer opens animate), banned words removed, phone More slot.
- Prototype gaps: hover lifts are not yet gated behind `(hover: hover)`; focus trap is not implemented for the command surface, drawer or index; no axe run; no screen reader, 200% zoom, Safari, 768 or 1024 check; keyboard walk only partly done; the phone People record has a back link but no screenshot of it.
- Hidden mode shrinks the hero figure to 28px (20px layout shift); a fixed-size mask would be better.
- Contrast: `contrast.py` passes all four themes (text pairs 4.5, line-strong 3) on token pairs, not on rendered pixels.
- The pay-run header holds no primary (it lives in the sticky next-step panel), a deliberate exception to the header rule.
- Sample data is fictional; headline numbers kept (933,730.94, 938,680.94, 908,430.94, 25,300.00); 148 people, leaver 191,702.27 not shown. Arabic text is machine-drafted, unreviewed, Latin digits.
- Clips show a drawn pointer dot, recorded at 1280x720 in headless Chromium.
