# Visual v2: kit and roll-out guide

Status (1 Dec 2026): the foundation is in place (tokens, icons, kit
primitives, palette gates). Restyled so far: the HR home spine and its
disclosure. Not yet done: the rail and top bar, the chart kit, the
Timeline and EmptyArt exports, the profile, the phone home and the
attendance screen. See HANDOFF.md section 4 for the remaining steps.

## Tokens

Colours, radii and elevation live in `apps/web/src/theme/tokens.css`
(four themes). Use tokens only: no colour literals in `.css` or `.tsx`
(a unit test enforces this). Key tokens:

- Surfaces: `--color-bg` (page), `--color-surface` (card),
  `--color-surface-2` (inset), `--color-raised` (menu).
- Lines: `--card-line` (the faint edge every card carries).
- Depth: `--elev-1`, `--elev-2`, `--elev-3`.
- Radius: `--radius-card` 14, `--radius-card-lg` 16, `--radius-control` 8.
- Accent: `--color-accent` (viridian), `--color-accent-soft`,
  `--color-accent-text`.
- Status: `--color-positive`, `--color-attention`, `--color-critical`,
  `--color-info`, each with `-line` and `-tint`.
- Spacing: `--space-1` (4 px) to `--space-8` (64 px). Gutters are 24 px
  (`--space-5`).

## Kit (`apps/web/src/ui/kit`, import from `ui/kit/index.ts`)

Each example below is the usage as written in the component files.

```tsx
// Card: the surface every block sits on.
<Card as="section" labelledBy="pay-title" pad="md">...</Card>
<Card href="#/people" variant="flat">...</Card>   // whole card is a link

// IconChip: an icon in a tinted square, beside a label.
<IconChip icon={Wallet} tone="accent" size={36} />
<IconChip icon={Landmark} hue="blue" size={44} />  // decorative hue

// StatusChip: icon and word; never colour alone.
<StatusChip tone="attention">Waiting for a decision</StatusChip>
<StatusChip tone="positive" quiet>Ready</StatusChip>

// StatTile: a headline figure with its change.
<StatTile label="Held pay" value={<Money value={held} />} // held: Fils
  icon={HandCoins} delta={{ text: "+2", dir: "up", tone: "attention" }}
  sub="Held out this run" />

// SectionHeader: the title row of every card.
<SectionHeader level={3} title="Expiries" count={4}
  action={<a href="#/people">All 4</a>} />

// ProgressBar: one value, or parts side by side. label is read aloud.
<ProgressBar label="29 ready, 2 need bank details" max={31}
  parts={[{ id: "ready", value: 29 }, { id: "bank", value: 2,
    tone: "attention" }]} />

// Avatar and AvatarStack: tinted initials, never photos of people.
<Avatar id="emp-001" name="Fatima Al Ketbi" size={40} presence="in" />
<AvatarStack people={people} max={4} size={32} />

// Delta: the arrow and the words, on its own beside a figure.
<Delta delta={{ text: "-AED 19,669.06", dir: "down", tone: "positive" }} />
```

```tsx
// Timeline: a dated rail; each item has an icon and a tinted card.
<Timeline label="History" items={[
  { id: "h1", date: "27 Oct", title: "Payslip ready", icon: FileText,
    tone: "info", meta: <StatusChip tone="positive">Done</StatusChip> },
]} dense />
```

Still to build (see HANDOFF section 6): `EmptyArt` (export it from
`kit/index.ts`), and the chart kit `Donut`, `Area`, `Bars`, `Spark`,
`ProgressRing`, `Legend`.

## Patterns (apply these to any page)

- SHELL: the rail (`shell/Rail.tsx`) has group labels (Work, Money,
  Company), count pills and a company card. The top bar holds the
  docked help button (`shell/TopBar.tsx`). A page changes nothing here.
- CARD: `Card` with `pad="md"`; a title row is `SectionHeader` (title,
  count, action on the right); body; an optional footer line in the
  12 px token for the source ("From ..., as of ...").
- STAT TILE: `StatTile` with `icon` (an `IconChip`), `label`, `value`
  (`<Money/>` for money), `delta` and `sub`. Four in a row on desktop, a
  2 by 2 grid on phone.
- LIST CARD: a `Card` with a `SectionHeader` and rows of 44 px minimum
  height. Each row: `Avatar` (32) for the person, the words, and a
  `StatusChip` or a pill (the verb in a tint: attention for Fix, info
  for Open, accent for Decide). Hairline between rows.
- AVATAR: `Avatar id name size` (tinted initials). Never a photo of a
  person. `AvatarStack` for a group.
- TIMELINE: `Timeline` for a dated history (year or date column, rail,
  tinted card with icon and label/value pairs).

**Informational or flat?** Use `informational` on a `Card` (or a flat
`StatTile`) when the box only shows information and nothing in it opens
anything: it sets `data-static`, which the dead-click check reads as "no
control expected". Use `<StatTile flat>` for a headline figure that only
informs: a hairline with no shadow, no hover or press styling, no focus
stop and no link or button role, with the label and value as `dt` and
`dd`. Leave both off for any tile or card that links or opens a sheet.
Use `container` on a `Card` that is not a control itself but holds real
ones (such as a list of links with a withdraw button): it sets
`data-static-self`, so the card is not tested and its contents are.

## Roll-out checklist (any page)

1. Keep every string and figure. Note any new visible string in
   `text-changes.md` (English and Arabic; mark Arabic for native review).
2. Wrap each block in a `Card`; give it a `SectionHeader`.
3. Replace each headline figure with a `StatTile`; money through `Money`.
4. Replace person names with `Avatar`; replace status words with a pill.
5. Use `ui/kit/icons.ts` for icons (never import from lucide directly).
6. Grid: 12 columns, 24 px gutters (`--space-5`), equal card heights.
7. Phone: one card per block, the primary action last and full width,
   no breadcrumb, 44 px targets.
8. Keep every existing accessible name: a `Card` or `StatTile` that
   had a name keeps it (`ariaLabel` or `labelledBy`).
9. Gates: `pnpm lines`, `pnpm -r typecheck`, the unit suite (the
   ui-conformance ratchet may need a line-number update only where the
   same site moved), the CSP check, and the after shots.

## Roll-out guide (converting a screen)

1. Read the screen's current component and list its visible strings.
   Do not change any of them.
2. Wrap each block in `Card`; put its title in `SectionHeader`.
3. Replace each figure with `StatTile`, passing `<Money/>` for money so
   Hide amounts still masks it.
4. Replace status words with `StatusChip` (keep the word).
5. Replace person names with `Avatar` (size 32 in lists, 40 in headers).
6. Put icons beside labels through `ui/kit/icons.ts`, never from
   `lucide-react` directly.
7. Put the blocks on a 12-column grid with 24 px gutters (`--space-5`).
8. Run `pnpm lines`, `pnpm -r typecheck`, `npx vitest run tests/unit`,
   the CSP check, then take before and after shots with
   `docs/design/visual-v2/shoot.mjs`.
9. If a visible string had to change, add it to `text-changes.md`.

## Do and do not

- Do use tokens, logical properties (`inline`, `block`) and 44 px targets.
- Do not put hover styles outside `@media (hover: hover)`.
- Do not use decorative gradients, glass, glow, emoji or purple.
- Do not call `Date.now()` or `new Date()` outside `main.tsx`.
- Do not use `.animate(` outside `ui/safeAnimate.ts`.
