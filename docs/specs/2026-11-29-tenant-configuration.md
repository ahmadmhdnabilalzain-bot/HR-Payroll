# Tenant configuration: specification and audit

Date: 29 Nov 2026. Status: SPEC plus AUDIT, challenge review pending.
No product code. Audit taken on commit aa66ea9 of this worktree (the
session branch before the fleet, shifts, recruiting, OKR, appraisal,
docs viewer and finance code landed; see 5.1).
Owner rulings served: LEDGER 24l (second client is an insurer; sector
profile; WPS behind the profile), 24m (many clients, one codebase,
configuration pack), 24b (least manual work), 24c (the bar is the real
product), 24f (one kernel, modules add data and rules), 24n (visual
rules), and the coordinator's binding addition 24q (a module that does
not fit a sector is built and hidden by configuration, never deleted or
parked).
Related: `2026-11-29-finance-bookkeeping.md` (3.17, 3.18, migrations
1801 to 1814).

This is engineering input, not legal advice. Law statements are quoted
from the repo's research notes and carry their status. Nothing here is a
compliance claim.

Path shorthand used in tables (all under the repo root):
W = apps/web/src, WT = apps/web/tests/unit, WE = apps/web/e2e,
D = packages/demo-data/src, DT = packages/demo-data/tests,
E = packages/engine/src, K = packages/wps/src,
C = packages/contract/src, A = packages/api/src.

## 1. Goal, rules, and the manual steps removed

### 1.1 Goal

One codebase, one build, many clients. Everything that differs between
clients is data held per tenant: a `TenantConfig` resolved from layers
(base, sector, sub-profile, client). No fork, no `if (client === ...)`
in code, no client word in a screen, a data builder or a test. A new
client is an onboarding checklist plus an import, not development.

### 1.2 Binding rules (from the ledger and the coordinator)

R1 Sector profile is `bank`, `insurer` or `sme`; `sme` has sub-profiles
`hospitality`, `logistics`, `construction`, `retail`,
`professional-services` (24m, 24l).
R2 WPS sits behind the profile (24l). A bank is excluded by text; an
insurer is unconfirmed; an SME is required (2.5).
R3 A module that does not fit a sector is BUILT and HIDDEN for that
client by a flag. It is never deleted, never parked in a branch
(24q). A hidden module leaves no dead link and no empty tile: the
navigation, Home board, search, command palette, reports, request
catalogue, notifications, exports and the expiry feed all read the same
flags (2.7).
R4 Tenant isolation is row-level security on `company_id`, plus a hard
test that no query runs without a tenant (4).
R5 Each module states which settings it adds (24m); it registers them
itself, so adding a module never edits a shared file (3.6).
R6 Visual rules stay (24n): ink, paper and grey; no accent hue, so the
client's brand is the logo and the letterhead, not the chrome.
R7 Arabic stays hidden until native review; the words map carries an
Arabic column marked NEEDS NATIVE REVIEW.
R8 A feature must say the manual steps it removes (24b rule 6).

### 1.3 Manual steps removed (24b rule 6)

- Onboard a client (Before: fork, find and replace words, edit seed, redeploy
  (many steps); After: pick sector, review pack diff, apply, import people (a
  checklist of 12 tracked steps, no code))
- Change who signs letters (Before: edit code or data file; After: edit the
  table in Setup, pack records the diff)
- Show a client only its modules (Before: delete screens; After: flags; nothing
  deleted)
- Prove a client sees no foreign wording (Before: read every screen; After:
  acceptance tests (8))

## 2. The TenantConfig model

`TenantConfig` is a zod schema in `packages/contract/src/tenant-config.ts`
(new file, owned by the tenant package step; see 6). It is the resolved
result of the layers in 3.3. Every leaf carries provenance
(`base`, `sector`, `sub-profile`, `client`) in the resolved view only,
never in the stored layer.

### 2.1 Identity and brand

- `identity.name`, `nameAr` (Notes: `nameAr` null until Arabic review)
- `identity.legalName` (Notes: as on the trade licence)
- `identity.tradeLicence` (Notes: number, authority, issue and expiry dates; the
  expiry feeds the one expiry feed)
- `identity.taxRegistrationNumber` (Notes: nullable; used by finance, never by
  the demo)
- `identity.emirate`, `address[]`, `phone` (Notes: letterhead and letters)
- `identity.letterhead` (Notes: tagline, footer, signatory line, `logoAssetId`,
  `logoDarkAssetId` (assets sit in the existing files store, kind `brand`),
  `brandColour` ("#rrggbb", used inside the PDF letterhead only, never on
  the app screens) and `demoMark` (every PDF, CSV and Excel file says
  "Demo, sample data"; a pack with a brand colour or a logo slot is a demo
  tenant whatever this flag says))
- `identity.languages` (Notes: `primary: "en"`, `secondary: "ar"`,
  `secondaryEnabled: false` until review)
- `identity.currency` (Notes: fixed `AED` (UAE only))
- `identity.timezone` (Notes: fixed `Asia/Dubai`)

The demo letterhead (`W/pdf/letterhead.ts`) becomes the base default
template; the Zarqan pack overrides only name and address.

### 2.2 Sector profile and what it drives

`sector.profile` is `bank | insurer | sme`; `sector.subProfile` is
null unless `sme`. The sector layer is a versioned file in the repo
(3.3), not a database row. What it sets:

- Words (2.3) (bank: employer "the bank"; insurer: "the insurer"; sme: "the
  company")
- `payroll.wps` (bank: `excluded`; insurer: `unconfirmed`; sme: `required`)
- Enabled modules (2.7) (bank: bank list; insurer: insurer list; sme: by
  sub-profile)
- Default rule-packs (bank: UAE labour, gratuity, GPSSA, VAT, CT; no WPS pack
  params shown; insurer: same as bank until counsel answers I11; sme: adds WPS
  pack (due date, 85% test))
- Report packs (bank: pay, headcount, Emiratisation, reconciliation, audit;
  insurer: same plus commission, regulated roles; sme: pay, headcount, WPS,
  shifts, cost per site)
- Who-signs defaults (bank: maker, HR manager, GM; payroll needs second
  approver; insurer: same; sme: HR manager, owner; GM optional)
- Request and letter templates (bank: bank letter, salary certificate, NOC,
  experience; insurer: same plus agent licence letter; sme: same plus site
  passes)
- Expiry rules (bank: visa, labour card, Emirates ID, passport, insurance;
  insurer: adds licences and certifications; sme: adds site passes, medical,
  safety cards)
- Grades (bank: grade ladder 1 to 10 (as the demo); insurer: company-entered;
  sme: company-entered or none)
- Leave policy (bank: UAE statutory set; insurer: same; sme: same plus
  rota-aware rules)
- Shift policy (bank: office hours, Ramadan hours; insurer: same; sme: fixed,
  rotating, split, night)
- Chart of accounts template (bank: finance 3.18 bank template; insurer: insurer
  template with `business_line`; sme: SME template (books mode))
- Regulated-role register (bank: off; insurer: on (company-entered licence or
  certificate per role); sme: off, optional)
- Emiratisation profile (bank: `sectorInScope` entered by HR; insurer: entered
  by HR; sme: entered by HR)
- Fraud controls (bank: ghost-employee, step-up IBAN change on; insurer: on;
  sme: on (step-up optional))
- Retention classes (bank: none by default (no sourced default); insurer: none
  by default; sme: none by default)

Rules: a sector layer may only set values with a cited source or a
product convention marked `convention`; unknown legal values stay `null`
and the dependent step is blocked with the reason shown (as the finance
spec does for insurer VAT). No sector layer states a penalty figure.

Sub-profile additions (modules switched on, all built, see 2.7):
`hospitality` rotating and split shifts, open shifts and swaps, uniform
and PPE, tips (company-entered); `logistics` fleet, fines and Salik,
driver passport, geofenced attendance, vendor SLA; `construction`
site passport, PPE, housing and bed space, geofenced attendance, vendor
SLA, heat-index break evidence; `retail` shifts, sales quota proposal,
commission hold-back; `professional-services` timesheets by client,
commission optional.

### 2.3 Terminology map ("words")

A flat catalogue of keys, three layers deep (base, sector, client),
shared by English and Arabic. `t()` (W/i18n/t.ts) already takes `{var}`
values; the tenant words are injected as default variables, so a
catalogue string says `{TheEmployer} checks it` and never "The bank".

- `employer` (bank: company name; insurer: company name; sme: company name)
- `theEmployer`, `TheEmployer` (bank: the bank, The bank; insurer: the insurer,
  The insurer; sme: the company, The company)
- `payrollBank`, `ThePayrollBank` (bank: the bank (it pays its own staff);
  insurer: the payroll bank; sme: the payroll bank)
- `payrollBankName` (bank: company-entered; insurer: company-entered; sme:
  company-entered)
- `hq` (bank: Head office; insurer: Head office; sme: Head office)
- `site`, `sites` (bank: branch, branches; insurer: office, offices; sme: site,
  sites)
- `salaryFile` (bank: Salary payment file; insurer: Salary payment file; sme:
  Salary file)
- `fileFormat` (bank: (none); insurer: (none); sme: SIF (shown only when
  `wps=required`))
- `staff` (bank: staff; insurer: staff; sme: staff or workers)

Two senses of "bank" must never share one key (found in the audit, 5.3):
`theEmployer` (the client itself) and `payrollBank` (the bank that
receives the file and sends the statement). Zarqan is both; Najma is
not. Bank words that mean the employee's own bank ("bank details",
"bank account", "bank letter", "bank statement") are generic and stay.

### 2.4 Modules and feature flags

`modules[id] = { enabled, flags{} , settings{} }`. A module manifest
(3.6) declares `requires`, `conflicts`, `needsConnector`. Dependency
rules, enforced at pack validation, at toggle time and in the dry run:

- enabling a module requires every `requires` module enabled (the UI
  offers "also switch on X"; a pack that does not is invalid);
- disabling is a hide, never a delete: data stays, is not shown, is not
  exported unless the auditor view is opened, and returns on enabling;
- a flag removed from a pack reverts to the module default;
- dependency cycles fail the registry test.

Core dependencies (full list in 7): recon needs pay-run; it needs
requests and assets; pro needs documents, expiry and `security.external
Share`; fleet needs expiry and, for fines recovery, pay-deductions and
who-signs; finance needs pay-run and approvals; commission clawback
needs finance; okr needs goals; appraisal evidence needs okr only as a
link.

### 2.5 Payroll route: WPS tri-state

`payroll.wps` is `required | excluded | unconfirmed`.

- `required` (Source: SME default; Product behaviour: WPS wording, SIF file, 85%
  test, due-date alerts, `wps-salary` calendar feed, employer id and routing
  code settings)
- `excluded` (Source: bank default; MOHRE Resolution 340 of 2026 Art 4(10) lists
  "Banks and financial institutions" as excluded (read in full, finance
  competitors note L4); Product behaviour: none of the WPS wording, no SIF
  label, no WPS calendar entry; the file is a salary payment file in the payroll
  bank's own format)
- `unconfirmed` (Source: insurer default; whether an insurer is a "financial
  institution" is open (Q25, I11; register SP01); Product behaviour: the
  register governs (24t, no counsel step): the WPS file, the SIF label and
  the due-date settings stay, beside a plain "not confirmed, the company
  decides" line on the Pay step and a Setup group with the status and an
  evidence reference (ministry reply, date, reference); an exclusion needs that
  evidence; no claim either way. This replaces the earlier text "same screens
  as `excluded`" and "Counsel to confirm")

`payroll.wageDueDate` is also `applies | unconfirmed` because the
research (Q1) does not say whether the first-of-month due date binds an
excluded employer; default `unconfirmed` for bank and insurer, so no
alert is invented. The product never states which value is lawful. The
real payment file format for excluded employers needs the payroll bank's
specification (24g item 7); until then the demo shows the existing
layout under the generic label "Salary payment file (sample layout)".

### 2.6 Other sections

- `rulePacks` (Content: `{ packId: { version, effectiveFrom } }` as the engine
  names packs (for example `ae-deadlines` 2026-06-01); statutory packs are
  `locked` and a client may pin a later version only through a reviewed pack)
- `reports` (Content: pack list and default dashboards per role)
- `signing` (Content: the who-signs table (request type, steps, roles,
  delegation limits), letter signing chains)
- `templates` (Content: request catalogue and letter templates (ids and
  versions; template bodies stay immutable versioned records, Plan 7))
- `expiry` (Content: document kinds, warning days (60, 30, 7 convention),
  owners)
- `hr` (Content: grades, leave policy ids, shift policy ids, holiday calendar,
  probation length)
- `finance` (Content: chart template id, posting-rule set id, VAT profile (null
  until counsel), period lock policy)
- `regulated` (Content: roles that need a licence or certificate, fields, expiry
  owner (insurer on; company-entered; no regulator instrument is assumed, I11))
- `integrations` (Content: `{ id: { enabled, region, dataLeavesUae, secretRef }
  }` for SSO, WhatsApp, email-in, calendar feeds, webhooks, API keys, ERP/GL
  export, bank statement import, document reading (OCR), e-sign; secrets are
  references, never values; the Plan 13 tables stay the store)
- `access` (Content: roles, labels (words), grants (3.6 registry), chairman
  read-only, IT sees no pay)
- `retention` (Content: classes, years, `basis` (citation or null), action
  `review` or `anonymise`, legal hold; no default (Plan 7 ruling))
- `security` (Content: MFA by role, session idle and absolute limits, IP allow
  list, password policy, external share links (PRO portal) allowed and expiry,
  step-up for IBAN change, hide-amounts default; floors set in base, a client
  may raise, never lower; numbers are product conventions the owner confirms)
- `onboarding` (Content: steps (identity, sector, modules, rule-pack review, org
  import, people import, who-signs, templates, integrations, security, parallel
  payroll run, sign-off by client and operator, go-live), each `todo; doing;
  blocked; done`, owner, evidence, date)
- `kind` (Content: `production` or `sandbox` (3.5))

Finding: the membership role CHECK in `001_tenancy.sql` allows four
roles (owner, hr, manager, employee) while the demo has five (hr, gm,
it, manager, employee). `access.roles` replaces the CHECK (migration
2007).

### 2.7 Modules, flags per sector, and the absent-module rule

Full module list with sector defaults is in section 7. The rule (24q):

1. The module registry (3.6) is the single source of what exists.
2. A single selector `enabled(moduleId)` reads the resolved config.
3. Navigation (`nav/registry.ts`, `nav/groups.ts`), the Home priority
   board and tiles, the section panel counts, search and the command
   palette (Cmd+K), report lists, the request catalogue, notification
   kinds, exports, the expiry feed kinds, the Ask answers and the
   item-page resolvers all filter through `enabled`.
4. A route of a hidden module returns the "not on for your company"
   page (one screen, tells HR where to switch it on), never a blank.
5. No tile, count or chip may be built from a hidden module's data. The
   Home board's counts are computed after the filter, so "N waiting"
   never includes hidden work.
6. Test (8, T9): for every tenant, every link, tile, palette entry and
   report row resolves to an enabled module, and every enabled module
   is reachable from some area.

## 3. Configuration packs

### 3.1 Format

One JSON file per layer, strict schema (unknown keys and unknown module
ids are errors), canonical form (sorted keys, no whitespace, UTF-8),
versioned. Schema in `packages/contract/src/tenant-pack.ts` (zod),
published as JSON Schema generated from the zod types and the module
fragments (3.6) into `docs/schemas/tenant-pack.schema.json`.

```
{ "packFormat": 1,
  "manifest": { "id": "najma-demo", "kind": "client",
    "extends": ["base@1", "sector-insurer@1"],
    "version": "1.0.0", "createdAt": "2026-11-29", "author": "...",
    "requires": { "app": ">=1", "modules": ["pay-run", "recon"] } },
  "config": { ...a TenantConfig patch... },
  "assets": { "logo": "sha256-..." },
  "seed": { "profile": "insurer-28", "rng": 2026 },
  "digest": "sha256-...",
  "signature": { "alg": "ed25519", "keyId": "...", "sig": "..." } }
```

Rules: `config` holds configuration only; people, pay and records are
never in a pack. `seed` appears only in sandbox packs and names a seed
generator, not data. Secrets and personal data are refused by the
schema (a scan test checks that no field matches an IBAN, Emirates ID,
email or token pattern).

### 3.2 Signing

`digest` is SHA-256 of the canonical `manifest` plus `config` plus
`assets`. `signature` is a detached Ed25519 signature by the operator's
pack key. It proves the pack came from the operator's pipeline unchanged;
it does not prove the content is lawful. Verification runs on the server
at apply time; the browser demo checks the digest only and says
"signature not checked in the demo". Key custody and rotation need the
owner's accounts and are an open item (10).

### 3.3 Layers and merge (base < sector < sub-profile < client)

`base`, `sector-*` and `sub-*` layers are versioned files shipped in the
repo (`packages/tenant/layers/`), so they are not tenant rows and
`GLOBAL_TABLES` stays at five tables (4.2). Only the CLIENT layer is
stored per tenant. Merge:

- objects deep-merge; scalars replace; arrays replace unless the array
  is keyed by `id`, where `{"$add": [...], "$remove": ["id"],
  "$set": {"id": {...}}}` patches are applied in that order;
- a base key may be `locked`: statutory rule-packs, security floors and
  audit settings cannot be weakened by a lower layer (validation error
  naming the key and the layer);
- every resolved leaf records the layer that set it (shown in Setup as
  "from the insurer defaults" or "set by your company");
- the client layer pins `baseVersion` and `sectorVersion`. A new sector
  version reaches a tenant as a diff to review (a pack), never silently.

### 3.4 Lifecycle: export, diff, review, apply, rollback

- Export (Behaviour: resolves the tenant, subtracts the sector and base layers,
  writes the client layer as a pack (what is special about this client))
- Diff (Behaviour: structural per key path with provenance, plus a plain summary
  ("Letters: GM added as second signer"); also diff pack against live config and
  pack against pack)
- Review (Behaviour: a review record stores the diff digest, reviewer, decision;
  the reviewer cannot be the author; client-owned keys (letterhead, who-signs,
  security, retention) also need the client's approver)
- Dry run (Behaviour: validates schema, layers, locks, dependencies, rule-pack
  availability, asset hashes; produces a data-impact report ("hides recon: 6
  open exceptions stay, not shown"; "shortens nothing"); writes nothing)
- Apply (Behaviour: one transaction: new `tenant_config_versions` row (parent,
  digest, applied by, reviewed by), each module's `applySettings` hook runs
  inside it, one audit entry per module and one for the pack; production needs
  two people (maker and checker), a sandbox does not)
- Rollback (Behaviour: re-applies version k as a new version n+1 (history is
  never rewritten); config only, so records a module wrote stay and the module
  is hidden again if the rollback disables it)

Packs never write another module's tables directly; apply calls the
module's own settings service, so that module's validation and audit
still run.

### 3.5 Sandbox tenant

A sandbox is a separate `company_id` with `kind = sandbox`, created
from a pack plus a seed generator (the demo builder generalised:
`buildDemoCompany(seed, config)`). Fictional data only, labelled
"Sandbox: fictional data", outbound integrations forced off by a guard
trigger, expires after a set time, resettable from the pack, and never
fed with production data. Same pack and seed give the same digest of
the seeded state (a test). Promotion is applying the same pack's
`config` to the production tenant through review; the seed never moves.

### 3.6 Module registry (adding a module never edits a shared file)

Every module owns a folder with `module.ts`:

```
defineModule({
  id: "recon", title: "reconciliation",
  requires: ["pay-run"], conflicts: [], needsConnector: [],
  settings: z.object({ ... }),            // schema fragment
  defaults: { base: {...}, bank: {...}, insurer: {...}, sme: {...} },
  permissions: ["recon.read", "recon.sign"],
  words: ["payrollBank", "salaryFile"],   // keys it uses
  expiryKinds: [], templates: [], reports: [],
  applySettings(tx, ctx, settings) {...}, // backend only
  seed(profile, rng) {...},               // sandbox only
})
```

Discovery: web uses `import.meta.glob("../**/module.ts", {eager:true})`
in one registry file that is written once and never edited again; the API
scans `packages/api/src/*/module.ts` at start; the contract package
exposes the fragments through `packages/contract/src/modules/<id>.ts`.
There is no generated index (a generated file would be a conflict
magnet). Registry tests: ids are unique; `requires` resolve; no cycles;
every default validates against its fragment; every word key exists in
the base words; every permission is declared once.

Honest note: today's shared lists are the same conflict pattern
(`W/nav/areas/index.ts` `ALL_AREAS`, the `ROUTE_GROUPS` join, the reducer
list in `W/demo/state.tsx`). The registry fixes the settings side only.
The navigation and route lists follow the same glob pattern in a later
step (6, step 13); until then each agent states its shared-file edits.

## 4. Tenant isolation

### 4.1 What the real backend does today (read in this tree)

- `companies`, `memberships`, `invites` and every tenant table have
  `company_id`, RLS enabled and forced, and policies that key on
  `app_company_id()` (migration 001 and later; `rls-catalog.test.ts`
  checks enabled, forced, a policy, `app_company_id()` in every policy,
  never `true`, and a write policy).
- `app_company_id()` reads `app.company_id`; an empty setting means no
  tenant and matches no row.
- `withTenant(db, ctx, fn)` (`A/db/tenant.ts`) runs one transaction as
  role `payroll_app` (NOBYPASSRLS) with `app.company_id` and
  `app.user_id` set locally. It is the only way application code reaches
  tenant data.
- `GLOBAL_TABLES` has five tables (`schema_migrations`, `users`,
  `sessions`, `sso_states`, `sso_identities`), pinned by the catalog test.
- Owner-connection paths exist: `A/db/files-sweep.ts`,
  `A/db/wfh-purge-all.ts` (it lifts FORCE inside a rolled-back
  transaction to list company ids), and the migration runner.
- `companies` holds `wps_employer_id` and `wps_bank_routing`; the
  `Company` contract (`C/company.ts`) has a required `wps` object, and
  the error `COMPANY_WPS_SETTINGS_MISSING` is raised in the SIF path.

### 4.2 What must be added

1. Behavioural isolation test, table driven from the RLS catalog: for
   each tenant table insert as company A, then as company B select,
   update and delete (expect zero rows), and insert with A's id
   (expect refusal by WITH CHECK). The present catalog test checks the
   shape of policies, not behaviour.
2. "No query without a tenant" (the hard test, 24m):
   a. Static: a test scans `packages/api/src` for database calls outside
      `db/` and outside a reviewed list of owner-connection files (today
      `files-sweep.ts`, `wfh-purge-all.ts`, `migrate.ts`); a new file
      fails until it is added with a reason (one path per line).
   b. Runtime: `createTestDb` installs a wrapper that throws
      `NO_TENANT` for any statement against a non-global table that runs
      outside `withTenant`, or inside it with an empty company. RLS alone
      would return zero rows silently; the wrapper makes it loud.
   c. Route sweep: every route in the OpenAPI list is called once as
      company A with a company B id; the result is a not-found, never
      data and never an empty success that hides a missing filter.
   d. `withTenant(null)` returns nothing and cannot write (test).
3. Config tables (all with `company_id`, RLS forced, tenant policy):
   `tenant_profile` (kind, sector, subProfile, baseVersion,
   sectorVersion), `tenant_config_versions` (append-only: SELECT and
   INSERT only, immutability trigger), `tenant_config_current`,
   `tenant_module_settings` (module id, schema version, jsonb),
   `tenant_pack_reviews`, `tenant_onboarding_steps`,
   `tenant_role_grants`, `tenant_sandboxes`. Base and sector layers are
   files, so no global table is added and the pinned allowlist stays.
   If a later decision puts layers in the database, the allowlist test
   changes in that step and says so.
4. Guards (triggers): sector changes only through an applied pack; a
   sandbox cannot enable an outbound integration; a version row cannot
   be updated or deleted; `kind` cannot change after creation.
5. Audit: every config change appends an audit entry (new allowlisted
   keys: `config.pack.dry-run`, `.applied`, `.rolled-back`,
   `.reviewed`, `module.toggled`).
6. `Company.wps` becomes nullable and the missing-settings error is
   raised only when `payroll.wps = required`.
7. The finance spec keeps its own `settings` table (1801) but reads the
   sector from `tenant_profile`; it must not add a sector column
   (single owner of the profile).

### 4.3 Migration numbers (no collisions)

Numbers already used or reserved, from the migrations folder and the
plans: 001 to 013; 070 to 079; 601 to 60x; 801 to 807; 901 to 908;
1001 to 1009 (Plan 10); 1101 to 1109 (Plan 11); 1201 to 1209 (Plan 12);
1301 to 1315 (Plan 13, 1309 and up used); 1401 to 1406 (Plan 14);
1501 to 1508 (Plan 15); 1601 to 1619 (Plan 16); 1701 to 1709 (Plan 17);
1801 to 1814 (finance). This spec takes **2001 to 2012** (2013 to 2019
free). The runner sorts numerically, so order of files is not an issue.
Before each merge the coordinator runs
`ls packages/api/migrations | sed 's/_.*//' | sort | uniq -d`, which
must print nothing, and greps the plans for a claimed range.

| No. | Content |
| --- | --- |
| 2001 | tenant_profile |
| 2002 | tenant_config_versions, tenant_config_current |
| 2003 | tenant_module_settings |
| 2004 | tenant_pack_reviews |
| 2005 | tenant_onboarding_steps |
| 2006 | brand asset kind in files (check constraint widened) |
| 2007 | tenant_role_grants; membership role CHECK relaxed |
| 2008 | tenant_sandboxes |
| 2009 | guards and immutability triggers |
| 2010 | backfill: one profile and version 1 per existing company |
| 2011, 2012 | reserved for module-flag and retention follow-ups |

### 4.4 What the browser demo does

No database. A `TenantConfig` object is resolved at start from bundled
pack files and held in a React context (`TenantProvider`); tenant picked
by `?tenant=zarqan|najma|mirsal|dana` (default `zarqan`; the offline
single-file build bundles all four packs, a few kilobytes each).
`useTenant()`, `useWords()` and `enabled(moduleId)` replace the
hard-coded strings and the module checks. `buildDemoCompany(seed,
config)` replaces the `DEMO_BANK` constant. Demo data that is client
vocabulary (departments, jobs, locations, grade descriptions) moves out
of code into per-profile seed generators (5.6). The demo never shows two
tenants' data at once and nothing is saved (as today).

## 5. Audit of hard-coded client-specific strings

### 5.1 Method and limits

Run at commit aa66ea9, this worktree only. It has no fleet, shifts
(beyond bb4 `ops/`), recruiting, OKR, appraisal, docs viewer or finance
code; those modules' settings in section 7 come from the ledger and
specs, code NOT READ. Counts are raw occurrences / files; the sense
column was assigned by reading the top files, not by regex (a phrase
regex cannot split "the bank" the employer from "the bank" that pays).
Source-line greps miss strings split across lines (for example "the
Wage " + "Protection System." in `W/i18n/en/payrun.ts` lines 149 to
150, which a one-line grep for "Wage Protection" does not find), so the
acceptance tests (8) run on evaluated catalogues and rendered text, not
only on source. Commands (re-run by the coordinator at step 0):

```
grep -rIoE "Zarqan|زرقان" <dir> | wc -l
grep -rIoE "\bbank(s|'s)?\b" <dir> | wc -l
grep -rIoiE "\bWPS\b|\bSIF\b|salary file|Wage|MOHRE" <dir> | wc -l
grep -rIoE "Head office|Khalidiya|Al Ain|Corniche|Abu Dhabi" <dir>
grep -rIoE "\b(Teller|AML|Credit and risk|Corporate banking|\
Retail and branches|Branch manager|Relationship (manager|officer)|\
Payments officer|Credit analyst|Head of corporate)\b" <dir>
```

Kinds: UI = string a user sees; DATA = fixture or seed; CMT = comment
or identifier (no change needed beyond tidy); TEST = test expectation;
DOC = documentation.

### 5.2 Summary by package (raw counts, occurrences / files)

| Search | W | D | E | K | C | A |
| --- | --- | --- | --- | --- | --- | --- |
| `Zarqan` | 1 / 1 | 9 / 7 | 0 | 0 | 0 | 0 |
| `Demo Bank` | 1 / 1 | 10 / 6 | 0 | 0 | 0 | 0 |
| Arabic بنك | 37 / 10 | 5 / 3 | 0 | 0 | 0 | 0 |
| Arabic زرقان | 0 | 2 / 2 | 0 | 0 | 0 | 0 |
| `the bank` | 70 / 38 | 53 / 20 | 0 | 1 / 1 | 1 / 1 | 0 |
| `bank's` | 7 / 5 | 13 / 7 | 0 | 0 | 0 | 0 |
| any `bank` word | 320 | 218 | 0 | 20 | 19 | 51 |
| `WPS` | 5 / 5 | 3 / 1 | 6 / 3 | 4 / 2 | 5 / 2 | 1 / 1 |
| `SIF` | 1 / 1 | 16 / 11 | 0 | 9 / 7 | 8 / 6 | 8 / 7 |
| `salary file` | 135 / 69 | 45 / 21 | 0 | 0 | 1 / 1 | 0 |
| `MOHRE` | 2 / 2 | 0 | 3 / 2 | 1 / 1 | 1 / 1 | 0 |
| `Head office` | 2 / 2 | 14 / 10 | 0 | 0 | 0 | 0 |
| `Khalidiya` | 1 / 1 | 4 / 3 | 0 | 0 | 0 | 0 |
| `Al Ain` | 2 / 2 | 9 / 7 | 0 | 0 | 0 | 0 |
| `Abu Dhabi` | 3 / 3 | 28 / 9 | 1 / 1 | 1 / 1 | 2 / 1 | 0 |
| banking vocabulary (see 5.1) | 19 / 11 | 32 / 14 | 4 / 2 | 0 | 0 | 0 |

Outside `src`: tests and e2e hold `Zarqan Demo Bank` in
`WT/pdf.test.ts` (1), `WE/sign-in-access.spec.ts` (3), `WE/pdf.spec.ts`
(1), `DT/wp3.test.ts` (1), `DT/wpe-policies.test.ts` (1). Docs: `bank` 28
and `Zarqan` 3 in `apps/web/DEMO.md`; `HANDOVER.md` 16 and 2;
`packages/demo-data/README.md` 11 and 1; `docs/demo/*` about 150 `bank` and
about 14 `Zarqan`. `Dubai` hits are mostly the `Asia/Dubai` time zone
and stay.

### 5.3 The two senses of "bank" (read, not regex)

- E, employer (Meaning: the client itself; Examples (file): W/pro/ProPortal.tsx
  24, 49, 64, 145 ("Back to the bank", "Requests to the bank");
  W/pro/PortalForms.tsx 19, 34, 115, 168; W/people/team/Positions.tsx 24;
  W/item/resolve-people.ts 155; D/grades.ts 30 to 48, 232 to 316 ("Runs the bank
  day to day"); D/wpe-hiring.ts 441; D/wp3.ts 113, 377; D/wpd-cost.ts 137;
  D/wpd-talent.ts 19 to 21, 209; Key: `theEmployer`)
- P, payroll bank (Meaning: receives the file, sends the statement; Examples
  (file): W/recon/* (about 36); D/recon-match.ts (44); D/recon.ts (10);
  W/i18n/en/payrun.ts 149 to 187; W/i18n/en/home.ts 42, 80;
  W/pay/gate/Advice.tsx 44 to 45; W/reports/screens/Files.tsx 16, 42;
  D/wpe-audit.ts 193; D/wp7.ts 274; D/wpe-esign.ts 477;
  W/demo/data/run-explain.ts 299; Key: `payrollBank`)
- G, generic (Meaning: the employee's own bank; Examples (file): "bank details"
  (42), "bank account" (27), "bank letter" (13), "bank statement" (12, but see
  P), "bank reference", IBAN fix; Key: none, stays)

Sense E and P are the same word in the bank demo and different words for
every other client. By this reading of the top files E is a few dozen
occurrences and P is a few hundred; the rest of the 628 `bank` hits
(all packages) are G, comments or the `BANKS` fixture list
(`D/wpf-signing.ts` 330 to 335), which includes "Zarqan Demo Bank" as
a letter addressee and must drop
it for any tenant that is that bank).

### 5.4 Audit table: client name, locations, bank vocabulary

- W/pdf/letterhead.ts (Count: 1 name, 2 address; Kind: UI; Proposed key:
  `identity.name`, `identity.letterhead.address`)
- D/company.ts (`DEMO_BANK`) (Count: 2 name, id, emirate; Kind: DATA; Proposed
  key: `identity.*` from pack)
- D/labels-en.ts, labels-ar.ts (Count: `company.name`, 3 locations, 8 dept and
  location keys, 19 job keys, 62 keys in all; Kind: DATA; Proposed key: seed
  vocabulary per profile (5.6))
- D/wpd-templates.ts (Count: 3 name, 3 places; Kind: UI (letter bodies);
  Proposed key: `{employer}`, `hq` in templates)
- D/wpf-signing.ts (Count: 1 name, 13 places, banks list, deputy title; Kind:
  DATA; Proposed key: `signing`, seed)
- D/recon.ts (Count: 1 account name, 10 bank; Kind: DATA; Proposed key:
  `payrollBankName`)
- D/wpe-safety.ts:47 (Count: `INSURER = "Zarqan Demo Insurance"`; Kind: DATA;
  Proposed key: `insurance.provider` seed (collides with an insurer client))
- D/wpd-talent.ts:127 (Count: "Zarqan Demo Academy"; Kind: DATA; Proposed key:
  `training.provider` seed)
- D/papers.ts:43,45 (Count: "Demo Bank"; Kind: DATA; Proposed key: seed)
- D/grades.ts (Count: 11 bank (E), 5 vocab; Kind: DATA; Proposed key: grade text
  per profile)
- D/work-today.ts (Count: 5 vocab, 1 place; Kind: DATA; Proposed key: seed)
- D/wp2.ts, wpe-messages.ts, wpe-bonus.ts (Count: 2, 1, 1 vocab; Kind: DATA;
  Proposed key: seed)
- D/time.ts, pension.ts, wpe-exit-files.ts (Count: 5, 5, 6 places; Kind: DATA;
  Proposed key: `hq`, `sites`)
- D/wpg-it.ts, wp3.ts, labels-en.ts (Count: 5, 5, 3 places; Kind: DATA; Proposed
  key: `sites`)
- W/it/ItAskForm.tsx, W/asks/parts.tsx (Count: 2, 1 places; Kind: UI; Proposed
  key: `hq`)
- W/people/moves/Transfers.tsx, W/people/papers/Pension.tsx (Count: 1 place, 1
  vocab; 1 place; Kind: UI; Proposed key: `sites`)
- E/tax/vat201-layout.ts, K/routing-codes.ts (Count: 1 each; Kind: CMT; Proposed
  key: none)
- C/examples-expenses.ts (Count: 2 places; Kind: DATA (contract examples);
  Proposed key: none (generic example))
- WT/pdf.test.ts; WE/pdf.spec.ts; WE/sign-in-access.spec.ts; DT/wp3,
  wpe-policies (Count: 1, 1, 3, 1, 1; Kind: TEST; Proposed key: read from config
  in a helper)
- apps/web/DEMO.md 315, 835, 1067; docs/demo/* (Count: 3; about 14; Kind: DOC;
  Proposed key: tag as Zarqan demo script; per-tenant docs later)

### 5.5 Audit table: WPS, SIF, salary file (wrong for a bank or an insurer)

- W/i18n/en/payrun.ts 149 to 160 ("under the Wage Protection System", "Not
  confirmed by MOHRE or a bank test") (Count: 3 sentences, split string; Kind:
  UI; Proposed key: `payroll.wps`, `salaryFile`)
- W/payrun/PayStep.tsx:56 (file chip "SIF") (Count: 1; Kind: UI; Proposed key:
  `fileFormat`)
- W/setup/rules/pages.ts 172 to 190 ("the WPS file", 10 `wps:` keys) (Count:
  about 12; Kind: UI; Proposed key: `payroll.wps` page hidden unless `required`)
- W/nav/short.ts:76 (`setup.wps`, Arabic "ملف WPS") (Count: 1; Kind: UI;
  Proposed key: area flag `wps`)
- W/nav/areas/core.ts, setup-rules.ts, recon.ts (Count: 2, 1, 5; Kind: UI;
  Proposed key: area flags)
- W/i18n/en/errors.ts:56, i18n/ar/errors.ts (Count: 1 each; Kind: UI; Proposed
  key: error shown only if `wps=required`)
- W/i18n/ar/welcome.ts:20 (Count: 1; Kind: UI; Proposed key: words)
- W/reports/source.ts, reports/more/source.ts, reports/ask/interpret.ts (Count:
  2, 1, 1; Kind: UI; Proposed key: report pack)
- W/reports/screens/Files.tsx ("Salary file register") (Count: 2; Kind: UI;
  Proposed key: `salaryFile`)
- W/demo/data/people.ts, run-detail.ts, run-explain.ts, run-figures.ts,
  adapter.ts (Count: 35 files in W mention wps or sif in total; Kind: UI, DATA;
  Proposed key: `payroll.wps`, `fileFormat`)
- W/api/mock/* (sif.ts, handlers-sif.ts, seed.ts) (Count: mock of the real API;
  Kind: DATA; Proposed key: mock follows the profile)
- D/recon.ts:189 to 235 (`WPS CREDIT` narrative, `WPS FILE PROCESSING FEE`)
  (Count: 3; Kind: DATA; Proposed key: payroll bank statement vocabulary per
  `wps`)
- D/sif.ts, wp7.ts, wpe-checks.ts, wpe-audit.ts (Count: 1, 2, 1, 1 `wps` keys;
  Kind: DATA; Proposed key: `fileFormat`)
- E/deadlines/dates.ts:55 (`deadline.wps.due`), rules/deadlines-pack.ts (Count:
  6 `WPS` in 3 files; Kind: rule; Proposed key: pack params apply only if
  `required`)
- E/payroll/not-computed.ts:21 (Count: note says "text unread"; Kind: UI
  (stale); Proposed key: Resolution 340 text is now read; fix the note)
- A/calendar/feed.ts:34 (`wps-salary` feed) (Count: 1; Kind: UI; Proposed key:
  feed kind only if `required`)
- A/payroll/sif.ts, A/routes/sif.ts, A/routes/company.ts (Count: 8 `SIF` in 7
  files; Kind: backend; Proposed key: route available only if `required`)
- C/company.ts, C/payroll.ts:28, primitives.ts (Count: 5 `WPS` in 2 files; Kind:
  contract; Proposed key: `Company.wps` nullable)
- packages/wps (whole package) (Count: 20 `bank`, 9 `SIF`; Kind: engine;
  Proposed key: kept; used only when `required` or for a bank-format later)

Known contradiction (LEDGER 24l): the bank demo's Pay step, the setup
page and the reconciliation narratives show WPS wording for a client
that Resolution 340 Art 4(10) excludes. Step 9 removes it for the bank
and the insurer on purpose (a planned change to the Zarqan golden
output, 6).

### 5.6 Config versus seed

Not everything bank-flavoured is configuration. Three kinds:

- Configuration (in the pack): names, words, flags, rule-pack pins,
  signing, templates, grades ladder shape, expiry kinds.
- Seed vocabulary (in a per-profile generator, never in screens):
  departments ("Retail and branches", "Corporate banking", "Credit and
  risk"), job titles (Teller, AML analyst, Relationship manager),
  locations ("Khalidiya branch", "Al Ain branch"), grade descriptions,
  suppliers and providers, people. Today these are in `D/labels-en.ts`,
  `D/roster-data.ts` and about 14 other files. Each profile ships its
  own generator: `bank-31`, `insurer-28`, `construction-40`,
  `hospitality-35`. A sandbox for the same tenant picks the generator by
  profile.
- Test vocabulary: each tenant has a forbidden-word list (8.1) that
  includes the other profiles' seed vocabulary.

## 6. Migration plan (small steps, parallel without shared-file conflicts)

Principles: every step keeps the Zarqan rendered output byte-identical
(class A) except step 9 (class B, listed in advance, reviewed with the
owner); each agent owns the files listed and states every shared-file
edit; shared files (`App.tsx`, `demo/state.tsx`, `nav/areas/index.ts`,
`i18n/en/index.ts`, the boundaries allow-list) are edited only in the
serial steps 0 to 3 and 13. Each i18n namespace file has one owning
step, English and Arabic together.

- 0 (Step: Audit script, golden snapshot, ratchet; Owns (files):
  `scripts/audit-tenant-words.sh` (new), `WE/golden-text.spec.ts` (new),
  `WT/tenant-words.test.ts` (new), `WT/tenant-words.allow.txt` (new); Needs:
  none; Size: M)
- 1 (Step: `@payroll/tenant` package: schema, base and sector layers, `resolve`,
  words, registry API, pure sha256 moved from `W/api/mock/sha256.ts`; Owns
  (files): `packages/tenant/*` (new), `C/tenant-config.ts`, `C/tenant-pack.ts`;
  one line each in the boundaries and demo-data-only tests; Needs: 0; Size: L)
- 2 (Step: Packs: `zarqan`, `najma`, `mirsal`, `dana` and sector files; Zarqan
  pack must equal today's strings; Owns (files): `packages/tenant/layers/*`,
  `packages/tenant/packs/*`; Needs: 1; Size: M)
- 3 (Step: Web provider: `TenantProvider`, `?tenant=`, `useWords`, `enabled`,
  letterhead, sign-in title, brand; Owns (files): `W/tenant/*` (new),
  `W/App.tsx`, `W/pdf/letterhead.ts`, `W/shell/*`; Needs: 2; Size: M)
- 4 (Step: Demo data takes config: `buildDemoCompany(seed, config)`, `DEMO_BANK`
  removed, labels split into generic and seed; Owns (files): `D/company.ts`,
  `D/labels-*.ts`, `D/types.ts`, `W/demo/data/adapter.ts`; Needs: 2, 3; Size: L)
- 5 (Step: Seed generators for insurer, construction, hospitality (roster, jobs,
  departments, locations, grades); Owns (files): `D/seed/*` (new); Needs: 4;
  Size: XL (3 parallel agents, one per profile))
- 6a (Step: Words, `recon` and `pro`; Owns (files): `W/recon/*`, `W/pro/*`,
  `D/recon*.ts`, `W/nav/areas/recon.ts`, `W/nav/areas/pro.ts`; Needs: 3, 4;
  Size: S)
- 6b (Step: Words, pay run, home, gate; Owns (files): `W/i18n/en,ar/payrun.ts`,
  `home.ts`, `W/payrun/*`, `W/pay/gate/*`, `W/home/*`; Needs: 3, 4; Size: M)
- 6c (Step: Words, people, grades, positions, hiring seeds; Owns (files):
  `W/people/*`, `W/item/*`, `D/grades.ts`, `D/wp3.ts`, `D/wpe-hiring.ts`,
  `D/wpd-*.ts`; Needs: 3, 4; Size: M)
- 6d (Step: Words, letters, templates, signing, e-sign; Owns (files):
  `D/wpf-signing.ts`, `D/wpd-templates.ts`, `D/wpe-esign.ts`,
  `W/setup/signing/*`; Needs: 3, 4; Size: M)
- 6e (Step: Words, reports, audit, checks, safety, papers; Owns (files):
  `W/reports/*`, `D/wpe-audit.ts`, `D/wpe-checks.ts`, `D/wpe-safety.ts`,
  `D/papers.ts`; Needs: 3, 4; Size: M)
- 6f (Step: Tests read config, not literals; Owns (files): `WT/pdf.test.ts`,
  `WE/*`, `DT/*`; Needs: 3; Size: S)
- 7 (Step: Module flags: navigation, Home, search, palette, reports, request
  catalogue, notifications read `enabled`; Owns (files): `W/nav/registry.ts`,
  `W/nav/groups.ts`, `W/home/board/*`, `W/shell/commands.ts`, `W/reports/*` list
  files; Needs: 1, 3; Size: L)
- 8 (Step: Module manifests: one `module.ts` per existing module (no shared
  edit); Owns (files): one folder each; Needs: 1; Size: M (parallel, one agent
  per 4 or 5 modules))
- 9 (Step: WPS behind the profile (class B golden change); Owns (files): web
  screens (`pages.ts`, `short.ts`, `PayStep.tsx`, errors), `D/recon.ts`,
  `D/sif.ts`, mock API; Needs: 4, 6b; Size: M)
- 10 (Step: WPS in engine and API: deadline pack, calendar feed, not-computed
  note, `Company.wps` nullable; Owns (files): `E/deadlines/*`,
  `E/rules/deadlines-pack.ts`, `E/payroll/not-computed.ts`,
  `A/calendar/feed.ts`, `A/routes/company.ts`, `C/company.ts`; Needs: 1; Size:
  M)
- 11 (Step: Backend: migrations 2001 to 2012, routes, RLS and no-tenant tests;
  Owns (files): `packages/api/*` config files; Needs: 1; Size: XL (3 parts))
- 12 (Step: Pack tooling: export, diff, review, dry run, apply, rollback,
  sandbox; Owns (files): `A/tenant/*`, `W/setup/tenant/*`; Needs: 11; Size: XL)
- 13 (Step: Registry for navigation and routes (glob), removing shared lists;
  Owns (files): `W/nav/areas/index.ts`, `A/http` route join; Needs: 7, 8; Size:
  M)
- 14 (Step: Acceptance wiring (8), docs per tenant, ratchet to zero; Owns
  (files): tests, `docs/demo/`; Needs: all; Size: M)

Order of risk: 0 to 4 serial (about two days of agent time), then 5, 6a
to 6f, 7, 8, 10, 11 in parallel (no shared files: each row lists its
own), then 9, 12, 13, then 14. Size key: S under an hour, M half a day, L
a day, XL several agents over a few days.

The ratchet (step 0): `tenant-words.allow.txt` lists, one path per line
and grouped by step with a blank line between groups, every file that
still holds a forbidden word. The test fails if a file not on the list
holds one and if a listed file no longer does (so owners delete their
lines). Final state: the list holds only packs, seed generators and
historical docs.

## 7. Modules and the settings each adds

Status: P = present in this tree, L = from the ledger or a spec, code not
read, Q = queued idea (24g to 24n rulings, built and hidden by default
where it does not fit). Sector columns: Y on by default, h hidden by
default (built, can be switched on), - not offered until its connector or
legal gate exists. Bank, insurer, and SME rows use the sub-profile
shorthand H hospitality, G logistics, C construction, R retail, S
professional services.

### 7.1 Core modules (P)

- pay-run (Settings it adds: `payroll.wps`, `wageDueDate`, `paymentFile`, pay
  calendar, holds, caps; bank: Y; ins: Y; sme: Y)
- people, org, grades (Settings it adds: grade ladder, positions, reports-to;
  bank: Y; ins: Y; sme: Y)
- time and leave (Settings it adds: leave policies, holidays, Ramadan hours;
  bank: Y; ins: Y; sme: Y)
- expenses, receipts (Settings it adds: expense policy, VAT recovery flags;
  bank: Y; ins: Y; sme: Y)
- documents, letters (Settings it adds: letter templates, signing chain, merge
  fields; bank: Y; ins: Y; sme: Y)
- hiring, onboarding, exits (Settings it adds: budget per position, offer
  template, exit checklist; bank: Y; ins: Y; sme: Y)
- goals, performance (Settings it adds: KPI sets, review cycle; bank: Y; ins: Y;
  sme: Y)
- channels (Settings it adds: WhatsApp, email-in, calendar feeds, webhooks, API
  keys, SSO; bank: Y; ins: Y; sme: Y)
- who-signs, requests (Settings it adds: approval table, request catalogue;
  bank: Y; ins: Y; sme: Y)
- expiry feed (Settings it adds: document kinds, warning days; bank: Y; ins: Y;
  sme: Y)
- messages, tasks (Settings it adds: announcements, channels; bank: Y; ins: Y;
  sme: Y)
- audit room, privacy (Settings it adds: retention classes, DSAR settings,
  auditor access; bank: Y; ins: Y; sme: Y)
- checks (fraud) (Settings it adds: thresholds (duplicate IBAN, bank change
  window), step-up; bank: Y; ins: Y; sme: Y)
- esign (Settings it adds: signer roles, document kinds; bank: Y; ins: Y; sme:
  Y)
- policies, planning, sandbox (Settings it adds: policy library, scenario
  sandbox; bank: Y; ins: Y; sme: Y)
- ERP export (Settings it adds: GL mapping, export format; bank: Y; ins: Y; sme:
  h)

### 7.2 Built this session and queued

- recon (Status: P; Settings it adds: `recon.matchWindowDays`, exception owners,
  statement format, fee accounts; bank: Y; ins: Y; sme: Y)
- it requests (Status: P; Settings it adds: equipment catalogue, stock
  thresholds, access catalogue; bank: Y; ins: Y; sme: Y)
- pro (PRO share) (Status: P; Settings it adds: `externalShare` allow, link
  expiry, portal fields, quotation limits; bank: Y; ins: Y; sme: Y (G, C: Y))
- appraisal (Status: L (in progress); Settings it adds: cycle dates, scales,
  calibration roles; bank: Y; ins: Y; sme: Y)
- okr (Status: L; Settings it adds: cycle, weights, check-in cadence, alignment
  tree; bank: Y; ins: Y; sme: h)
- fleet (Status: L (queued); Settings it adds: vehicle expiry kinds, fine
  recovery proposal, Salik, handover checklist; bank: h; ins: h; sme: G: Y,
  others h)
- shifts and rosters (Status: P (bb4) plus L; Settings it adds: patterns (fixed,
  rotating, split, night, Ramadan), coverage rules, swap rules, open-shift
  bidding, per-branch calendars; bank: h; ins: h; sme: H, G, C, R: Y)
- recruiting (deep) (Status: L; Settings it adds: requisition budget link,
  scorecards, pipeline stages, agency tracker, referral bounty; bank: Y; ins: Y;
  sme: Y)
- docs viewer (Status: L; Settings it adds: viewer types, watermark,
  split-screen reader; bank: Y; ins: Y; sme: Y)
- finance and bookkeeping (Status: L (spec); Settings it adds: chart template,
  posting rules, VAT profile, periods, books mode; bank: Y (sub-ledger); ins: Y
  (sub-ledger); sme: books mode h)
- document intelligence (Status: Q; Settings it adds: reader port, confidence
  threshold, targets; bank: h; ins: h; sme: h (needs OCR check))
- regulated-role register (Status: Q; Settings it adds: role list, licence
  fields, expiry owners, training register; bank: h; ins: Y; sme: h)
- commission and clawback (Status: Q; Settings it adds: rule set, hold-back,
  release sign-off; bank: h; ins: Y; sme: R: Y)
- ghost-employee and step-up (Status: Q; Settings it adds: detectors, step-up
  roles; bank: Y; ins: Y; sme: Y)
- evidence binder (Status: Q; Settings it adds: dossier contents, PDF template;
  bank: Y; ins: Y; sme: Y)
- data room (Status: Q; Settings it adds: access list, index; bank: Y; ins: Y;
  sme: h)

### 7.3 Field, housing, shift, PPE, geofence, vendor SLA, sales, others

All are BUILT and hidden for clients they do not fit (24q). Gate column
names the legal or connector step before "done".

- client-site credential passport (Settings it adds: site list, required
  documents per site; Default on for: C, G; Gate: expiry feed)
- housing and bed space (Settings it adds: properties, leases, bed limits
  (company-entered); Default on for: C, H; Gate: municipal limits
  company-entered)
- PPE and uniform lifecycle (Settings it adds: item kinds, expiry, reorder
  level; Default on for: C, G, H; Gate: none)
- geofenced field attendance (Settings it adds: sites, radius, consent text,
  clock-in only; Default on for: C, G; Gate: notice and consent, PDPL check)
- outsourced-vendor SLA verifier (Settings it adds: vendors, QR points,
  deduction proposal rules; Default on for: C, G, H; Gate: finance sign-off)
- heat-index midday-break evidence (Settings it adds: break window dates as
  company-entered; Default on for: C, G; Gate: MOHRE text to read)
- emergency roll-call (Settings it adds: channels, drills; Default on for: all
  h; Gate: connector for SMS)
- safety micro-training (Settings it adds: languages, confirmation step; Default
  on for: C, G, H; Gate: native translation review)
- temp-worker dispatch (Settings it adds: agencies; Default on for: h; Gate:
  MOHRE position)
- sales quota proposal (Settings it adds: quota sets, basis; Default on for: R;
  Gate: proposal only)
- tips and service charge (Settings it adds: pool rules (company-entered);
  Default on for: H; Gate: counsel)
- per-diem and travel settler (Settings it adds: rates by grade; Default on for:
  Y all but h for C; Gate: receipts reader)
- dependant visa, tickets, schooling (Settings it adds: allowance rules, PRO
  lead days (60); Default on for: Y bank, ins; h SME; Gate: none)
- multi-entity recharge (Settings it adds: entities, split rules; Default on
  for: h; Gate: finance, counsel)
- shadow-subscription finder (Settings it adds: card sources; Default on for: h;
  Gate: finance ledger)
- approval-latency heatmap (Settings it adds: none (process data); Default on
  for: Y; Gate: none)
- role-creep indicator (Settings it adds: role profiles; Default on for: Y;
  Gate: none)
- org merge sandbox, bus-factor (Settings it adds: scenario settings; Default on
  for: h; Gate: none)
- retention-risk indicators (Settings it adds: HR-owned inputs, viewers; Default
  on for: h; Gate: PDPL note)
- knowledge capture at exit (Settings it adds: question sets, consent; Default
  on for: h; Gate: consent)
- whistleblower channel (Settings it adds: reviewer roles; Default on for: h;
  Gate: security review)
- ESG workforce report (Settings it adds: report pack; Default on for: h; Gate:
  none)
- career lattice (Settings it adds: grade ladder link; Default on for: Y; Gate:
  gratuity from engine only)
- market salary radar, salary verification (Settings it adds: sources; Gate:
  lawful source, counsel)
- cash-flow forecast, card auto-freeze (Settings it adds: connectors; Gate:
  connector)

Parked sector modules in 24l return here as flagged modules; none is
removed. Modules marked `-` are not offered until their gate clears (the
flag exists, the registry refuses to enable it, and the Setup page says
why).

### 7.4 Sector default packs: which modules each enables

- `sector-bank@1` (Enables (beyond the core list 7.1): recon, it, pro,
  appraisal, okr, recruiting, docs viewer, finance (sub-ledger), ghost-employee,
  evidence binder, data room, dependants; `payroll.wps = excluded`)
- `sector-insurer@1` (Enables (beyond the core list 7.1): the bank list plus
  regulated-role register, commission and clawback; `payroll.wps = unconfirmed`)
- `sector-sme@1` (Enables (beyond the core list 7.1): core, recon, it, pro,
  recruiting, docs viewer, ghost-employee; `payroll.wps = required`; finance
  off)
- `sub-hospitality@1` (Enables (beyond the core list 7.1): shifts, open shifts,
  swaps, PPE and uniform, tips, vendor SLA, safety micro-training)
- `sub-logistics@1` (Enables (beyond the core list 7.1): fleet, fines and Salik,
  geofenced attendance, vendor SLA, PPE, site passport)
- `sub-construction@1` (Enables (beyond the core list 7.1): site passport, PPE,
  housing, geofence, vendor SLA, heat evidence, safety micro-training, shifts)
- `sub-retail@1` (Enables (beyond the core list 7.1): shifts, sales quota
  proposal, commission hold-back, PPE and uniform)
- `sub-professional@1` (Enables (beyond the core list 7.1): timesheets by
  client, commission optional)

## 8. Acceptance tests

Four demo tenants, all fictional, each produced from a pack (3.5):

- Zarqan Demo Bank (Profile: bank; Why it is in the suite: the reference; must
  not change except step 9)
- Najma Demo Insurance (Profile: insurer; Why it is in the suite: no bank words,
  no WPS wording)
- Mirsal Demo Contracting (Profile: sme, construction (field heavy); Why it is
  in the suite: field modules shown, bank and insurer modules hidden)
- Dana Demo Hospitality (Profile: sme, hospitality (shift heavy); Why it is in
  the suite: shifts shown, `wps = required` shown, others hidden)

### 8.1 Forbidden and required words

- Najma (Forbidden anywhere: `Zarqan`, `زرقان`, `\b[Tt]he bank('s)?\b`
  (the WPS words are NOT forbidden for Najma while its route is `unconfirmed`,
  register SP01; they must come with "not confirmed"), `wps-salary`, Teller, "Corporate banking",
  "Retail and branches", Khalidiya, "Al Ain branch", "Branch manager", "Core
  banking"; Required somewhere: `Najma Demo Insurance`, "the insurer", "payroll
  bank", the regulated-role register)
- Mirsal (Forbidden anywhere: all of Najma's list except Najma's own name, plus
  "Najma"; Required somewhere: `Mirsal Demo Contracting`, "site passport",
  geofence, PPE, housing)
- Dana (Forbidden anywhere: same; Required somewhere: `Dana Demo Hospitality`,
  shifts, open shifts, and the WPS wording (`required`))
- Zarqan (after step 9) (Forbidden anywhere: `Wage Protection`, `\bWPS\b`,
  `\bSIF\b`; Required somewhere: `Zarqan Demo Bank`, "the bank")

Generic phrases stay allowed everywhere: "bank details", "bank account",
"bank letter", "bank statement", "IBAN", MOHRE as a ministry name.
Sector seed vocabulary is added to each list from the other profiles'
seed files automatically (a test builds the list from the seed
generators, so a new profile extends every other list).

### 8.2 Checks

- T1 (Check: Source scan with ratchet; Method: grep test over `W`, `D`, `E`,
  `C`, `A`, `K` for the audit patterns; fails for a file not on the allow list;
  fails for a listed file that is clean)
- T2 (Check: Catalogue scan; Method: evaluate the English and Arabic catalogues
  with each tenant's words (this catches split strings) and test every value
  against the forbidden list)
- T3 (Check: Data scan; Method: build demo data per tenant, walk every string in
  the object graph, test against the list)
- T4 (Check: Render test; Method: Playwright over `leak-routes.json`, every
  route for all five roles, `?tenant=<id>`; collect `innerText`, aria labels,
  titles, placeholders, SVG text, input values and `document.title` (the way
  `leak-scan.spec.ts` does) and test against the list; also the command palette
  and the notification bell)
- T5 (Check: Documents; Method: generate every PDF letter, report and case pack,
  and every CSV and Excel export header per tenant; text must carry the tenant
  name and no forbidden word)
- T6 (Check: Zarqan golden; Method: the rendered text of every route is
  identical to the step 0 snapshot after steps 1 to 8; step 9 updates it once
  with a reviewed diff; headline numbers unchanged (31 people, the October pay
  figures, HR "Waiting for a decision" 4))
- T7 (Check: Config unit tests; Method: schema strictness, layer merge and
  locks, keyed array patches, dependency and cycle checks, digest stability,
  diff, dry run writes nothing, apply then rollback restores the digest, sandbox
  same pack and seed give the same digest, no secret or personal data pattern in
  a pack)
- T8 (Check: WPS tri-state; Method: for `excluded` and `unconfirmed`: no WPS
  wording, no SIF chip, no `wps-salary` feed entry, no due-date alert,
  `Company.wps` null accepted; for `required`: all of them present (guards
  against over-hiding))
- T9 (Check: Module flags; Method: for each tenant: every nav link, Home tile,
  palette entry, report row, request type and notification kind maps to an
  enabled module; every enabled module is reachable; hidden-module routes show
  the "not on" page; counts exclude hidden work)
- T10 (Check: Isolation; Method: the backend tests in 4.2 (behavioural RLS,
  no-query-without-tenant, route sweep))
- T11 (Check: Module registry; Method: unique ids, resolvable `requires`, no
  cycles, defaults valid, word keys exist)

Pass bar: T1 to T11 green on the exact commit, then a browser walk of
each tenant's Home, Pay, People and Setup as HR and as GM (LEDGER 24c).
Status vocabulary stays: demo scene, backed, verified.

## 9. Rollout order and size

- A, serial base (Steps: 0, 1, 2, 3, 4; Result: one config object drives name,
  words and seed; Zarqan output unchanged; Size: about 2 days)
- B, parallel (Steps: 5 (three agents), 6a to 6f, 7, 8, 10, 11 part 1; Result:
  words migrated, flags read everywhere, seeds for three profiles, backend
  tables; Size: about 3 days with 6 to 7 agents (the machine limit in 24a is
  about seven))
- C, integration (Steps: 9, 12, 13; Result: WPS behind profile, pack tooling and
  sandbox, registry for nav and routes; Size: about 3 days)
- D, acceptance (Steps: 14; Result: T1 to T11 green, browser walk per tenant,
  docs per tenant; Size: about 1 day)

Merges stay serial, each with typecheck, `pnpm lines` and the web and
demo-data unit tests (24 serial rule). Class A steps must keep T6 empty.

## 10. Open questions and risks

Q1 Is an insurer a "financial institution" for WPS Art 4(10)? Open
(finance spec Q25, I11). The tri-state avoids a claim; counsel to answer.
Q2 Does the wage due date bind an excluded employer? Open (competitors
note Q1). `wageDueDate = unconfirmed` for both.
Q3 Pack signing key custody and rotation: needs the owner's accounts.
Q4 The payroll bank's file format for excluded employers: needs the
bank's specification; until then a labelled sample layout.
Q5 Role model: the real backend has four roles, the demo five; migration
2007 replaces the CHECK; confirm the role names with the owner.
Q6 Sector layers as files means a sector upgrade ships with a release;
accepted because it keeps the tenant tables out of the global allowlist.
Q7 Retention: no sourced default exists; every class stays `null` until
the client's counsel decides.
Q8 Insurance-sector record-keeping and outsourcing instruments were not
read (finance spec I11); no insurer-specific legal setting is assumed.
Risk: the ratchet allow-list is a shared file; one path per line with a
blank line between steps keeps merges clean, the same pattern the
boundaries test already uses.
Risk: the hide-by-flag rule touches many lists; T9 is the guard and is
built in step 7 before modules are added.
Risk: Arabic copy for the words map is unreviewed and stays hidden.
Biggest risk overall: step 5 (seed generators) is large and carries
vocabulary that a reader will judge as the product; each profile needs a
domain read before it is shown to a prospect.

## 11. Build status (29 Nov 2026, the serial kernel)

Built, with the files: the audit and its ratchet (step 0:
`scripts/audit-tenant-words.mjs`, `.test.mjs`, `tenant-words.baseline.json`;
counts by package, not the per-file allow list of 6); the `@payroll/tenant`
package (step 1: config schema, pack format and digest, layer merge with
locks and provenance, diff, dry run, module manifest checks, base and sector
layers, the Zarqan pack); the module registry (steps 8 and 13 for the shared
lists: `apps/web/src/kernel`, a `module.ts` and `module.ui.tsx` per module);
the tenant words, the salary-file route as a setting and its web gating
(steps 3 and 9, web side: `apps/web/src/tenant`); migrations 2001 to 2010 and
the isolation tests (step 11, part 1).

Differences from the text above, on purpose:

- 2006: the kind of a file is the prefix of `attached_to` and the existing
  check already accepts `brand`, so there was nothing to widen; 2006 adds a
  constraint that a brand asset is a PNG or JPEG of at most 1 MB.
- 2007: the role CHECK is replaced by a name pattern; which roles exist is
  decided by `tenant_role_grants` in the application (open question Q5).
- 2010: every existing company is backfilled as `sme` (the route `required`,
  as the API already requires the WPS settings), version 1, digest
  `backfill`. 2011 and 2012 stay reserved and have no file.
- The salary-file words for Arabic are carried by `wordsAr`, a second words
  map (the English words are not valid inside Arabic text).
- The ratchet counts words per package; it does not list files.

Step 10, engine and API (built 29 Nov 2026, the salary-file route outside the
web; revised the same day for register SP01, see below). Two predicates in the
engine decide everything: `wpsComputed(route)` is true for `required` and
`unconfirmed` and false only for `excluded`; `wpsConfirmed(route)` is true only
for `required`. The three values stay three values. For `excluded` no WPS due
date, alert date, fine figure or file obligation is computed (the WPS params
are removed from the deadline packs, `wpsDeadlineFor` returns no deadline and
keeps the route name), the `wps-salary` calendar entry is not made, the payslip
not-computed list drops its WPS line, the reimbursement note that names the WPS
file is not shown, `Company.wps` is `null` (and a write to it is refused, not
dropped), and the WPS file paths answer 404. `excluded` uses the neutral paths
`/v1/pay-runs/{id}/salary-file` and `/v1/salary-files/{id}` (`/download`),
which answer 404 for the other two routes. The neutral file is the sample
layout with an all-zero header (the payroll bank's format needs its
specification, 24g item 7) and carries "Sample layout. Not confirmed by any
bank test." `required` behaves as before, with one addition to the company
record: `wpsRoute` (beyond the brief, so a client can tell the three routes
apart).

Revision for SP01 (owner's technical call, conservative): an `unconfirmed`
route computes and shows everything `required` does, because a missed deadline
costs more than an extra alert, and frames every string as not confirmed. The
packs are the packs themselves; `wpsDeadlineFor` returns the same dates with
each trace label tagged "(not confirmed)" and a `note`; the `wps-salary`
calendar entry is made (same uid and date, the summary ends " - not confirmed"
and the description carries the fragment); the payslip keeps its WPS test line
with the fragment added; `Company.wps` is returned and may be written; the
reimbursement note on the run and the payslip is the same note with the
fragment (`REIMBURSEMENT_NOTE_UNCONFIRMED`); the file is the SIF file on the
SIF paths, with the same bytes as `required` and the file name `.SIF`, and
its record carries `SIF_STATEMENT_UNCONFIRMED` (the statement is derived from
the route when the record is read, so a file made under `required` reads with
the framed statement after a change to `unconfirmed`). The neutral paths answer
404 for `unconfirmed`. The fragment is one text in the engine and the contract
(`ROUTE_NOT_CONFIRMED`, pinned by a test): "Whether the Wage
Protection System applies to the company is not confirmed; the company
decides." No string for this route says
it applies or is lawful; an `excluded` setting needs the evidence the register
asks for. The `payroll.wageDueDate` setting is not wired (no neutral due-date
alert is invented). The Najma forbidden word `wps-salary` (8.1) no longer
holds: that calendar entry is made for an `unconfirmed` tenant, framed as
above. The route is stored as `tenant_profile.wps_route`
(migration 2013: 2011 and 2012 stay reserved, no file), default `required`; a
company with no profile row reads as `required`; it changes only in the same
transaction as a new config version (the 2009 guard, widened). A stored file
belongs to the kind it was made for (`.SIF` or `.txt`); after a change between
`excluded` and another route the other kind's file answers 404 and a new file
is not made (regenerate after a route change is not built). Headline figures
are the same on all three routes.

Not built: step 2 beyond the Zarqan pack (no Najma, Mirsal or Dana pack),
steps 4 to 7 (seed generators, words migration, module flags), step 9 outside
the web (engine, API, `Company.wps` nullable), step 12 (apply, rollback,
review, sandbox services), the route sweep of 4.2 c, the JSON Schema file.

### 11.1 Build status, insurer as the second tenant (29 Nov 2026)

Built: module flags (step 7): `enabled(moduleId)` in `apps/web/src/tenant/
modules.ts`; the registry names the owner of each area, section and item kind
and filters its note, task, tail-note and Home-tile providers on request (it
is never filtered itself, so a hidden module keeps its data); `isReachable`
(panel, bar, palette, "go to", Reports list), the inbox, the Home boards, the
views ("not on for your company" page) and the item resolver read it. A module
adds a Home tile with `tiles` and a report line with `Area.blurb`, with no
shared edit. Test T9 and the three-tenant test are in
`tests/unit/module-flags.test.ts` and `tests/unit/tenants-three.test.tsx`.

Packs (step 2, part): `najma` (insurer: its words, `unconfirmed` route, two
modules on, five sample regulated roles) and `mirsal` (SME, construction,
route `required`); the insurer layer turns on `commissions` and
`regulated-roles`; the bank layer and the Zarqan pack are unchanged. The PDF
letterhead reads the tenant's identity (step 3, part).

Modules (insurer only, `sectors: ["insurer"]`): `commissions` (agent and
broker statements, cancelled policies that give commission back, a report;
register IN01) and `regulated-roles` (register of listed roles with the fact
of a record, sign-off as complete as entered, a report; register IN02). Each
adds one state slice, one item kind, one section, a Home tile and its own
audit lines; one setting, `commissions.clawbackWindowDays`.

Decided (register governs over this spec, 24t): the `unconfirmed` route keeps
the WPS file and its label (see 2.5); the Najma forbidden list no longer
holds the WPS words (8.1).

Not built: steps 4 and 5 (Najma and Mirsal still render the bank roster, the
company name inside demo data and the bank's department names; the three-tenant
test proves words, modules, wording and figures, not a different workforce);
the regulated-role record is not yet a kind in the expiry feed; the leak scan
(`e2e/leak-scan.spec.ts`) walks the default tenant only, so the insurer
routes need a `?tenant=najma` pass; Setup has no editor for `regulated.roles`
or the commission settings (they come from the pack).

steps 4 to 7 (seed generators, words migration, module flags), step 12 (apply,
rollback, review, sandbox services, and the write of `wps_route` by an applied
pack), the route sweep of 4.2 c, the JSON Schema file, a web client method
for the neutral salary file paths, the expense payouts report note and CSV
header (they still carry the reimbursement note), and the `sifFileId` field
name on a pay run.

### 11.2 Build status, the workforce and the editors (29 Nov 2026)

Built: steps 4 and 5 for the insurer and the contractor. The demo data
takes the tenant: `@payroll/demo-data/workforce` holds one active
workforce (process-wide, as the tenant is one choice per page), set by
`apps/web/src/tenant/workforce.ts` where the tenant is set
(`setTenantConfig`, first resolve; `null` restores the default).
`buildDemoCompany` reads it, so a company and its grade tables never
disagree. A workforce changes the company's name, Arabic name and
emirate (from the tenant's identity), the 31 people, the grade bands and
allowances, the email domain and employee number prefix (both derived
from the name), and the words on the department, job and site labels.
It keeps every key: slot `emp-001`, `dept-ops`, `it-manager`,
`br-khalidiya` stay positions in the organisation, so the derived
modules that look people up by those keys still resolve and every planted
case lands on the same seat. The default workforce is the shipped demo
company and its output is byte-identical (806 pure functions of the
company fingerprinted before and after; headline numbers unchanged).

Also built: Setup editors for `regulated.roles` (add a role, take one
off; a role with a record on file stays) and for the clawback window
(HR and the General manager only, stored in the demo state with an undo,
audited, read by every screen through one selector); regulated-role
records with an end date in the one expiry feed for the insurer only
(kind `regulated-role`, shown "Role record"); sales commission as its own
module `sales-commission` (on for a bank, hidden for the others, its
route answers "not on for your company"); a `?tenant=najma` and
`?tenant=mirsal` pass in the leak scan and the dead-click specs (written,
not run); each other tenant has its own route list in
`apps/web/e2e/leak-routes.t` (the default list in `leak-routes.d` is
unchanged as a set, so the golden text walks what it always walked).

Not built, on purpose: the derived modules still carry the bank's
vocabulary in prose and fixed text (step 6): the KPI library, objectives,
requisition titles and incident stories, the letter templates, training
provider, the `zarqan-demo.test` addresses and `ZB-` references inside
the connection, signing and IT pages, the move to "teller" at
`br-khalidiya` in the people history. The email domain constant
(`DEMO_EMAIL_DOMAIN`) and the `ZB-` references outside the roster are not
yet taken from the name. The contractor seed serves every SME
sub-profile until the hospitality and logistics seeds exist. Per-role
`expiryOwner` and `fields` of a regulated role are not editable.

### 11.3 Build status, routes, pack tooling, tests and the ratchet (29 Nov 2026)

Built (the task's steps 11 to 14; the numbering of section 6 differs).

Step 11, read-only routes. `GET /v1/tenant/config` (every role: name,
sector, sub-profile, kind, route, words in both languages, module
switches, current version), `GET /v1/tenant/config/full` (owner: the
whole resolved config, the layer that set each value, the current
version, the client pack id), `GET /v1/tenant/versions` and
`GET /v1/tenant/versions/{version}` (owner: the list, and one stored
pack as applied). The pure part is `resolveStored` in `@payroll/tenant`
(`src/serve.ts`): profile row, stored versions and the company record
to one config on the layers this build ships. A stored version is one
of three shapes (`backfill`, `route-change`, `pack`); anything else, a
digest that does not match, a layer version this build does not ship, or
a pack that does not extend the profile's sector layer is an error, never
a guess. The profile row's route and the company's name and Arabic name
win over the stored pack (they are the stores the API already trusts).
With no profile row the answer is the first-company default, marked
`unset`, as `Company.wpsRoute` does. Security, access, integrations,
retention and onboarding reach the owner only. The API image now carries
the tenant package (`deploy/Dockerfile`). Not built: apply, review,
rollback, export, the sandbox services, a dry-run route, any write.

Step 12, pack tooling (`pnpm tenant <command>`, `src/cli.ts`):
`list`, `validate <pack>`, `lint <pack> [--strict]`, `diff <a> <b>`,
`scaffold --id --name --sector [--sub-profile] [--name-ar] [--format ts]
[--out]`. A pack is a bundled tenant id or a JSON file. Lint is one
definition (`src/lint.ts`) shared with the tests: schema, digest,
secrets, layers, locks, unknown modules (against the web app's module
files), claim wording, another client's name, another sector's seed
vocabulary (`layers/vocabulary.ts`), the demo mark rule (24u), and
Arabic forms (warnings). Scaffold writes only to a path that does not
exist, invents no address, licence, telephone or colour, and starts a
new client as a sandbox.

Step 13, the test set. See the table below. T2 and T3 are a ratchet
(`apps/web/tests/unit/tenant-forbidden.test.ts` and its baseline): a new
offender fails, a cleaned one is reported and never blocks.

- T1 (Status: counts, not a per-file list; Where:
  `scripts/audit-tenant-words.test.mjs`)
- T2 (Status: new, ratchet; Where: `tenant-forbidden.test.ts`)
- T3 (Status: new, ratchet; Where: `tenant-forbidden.test.ts`)
- T4 (Status: written, NOT RUN (browser); Where: `e2e/leak-scan.spec.ts`)
- T5 (Status: existing; Where: `tenant-letterhead.test.ts`,
  `tenants-three.test.tsx`)
- T6 (Status: golden is a browser spec, NOT RUN; the headline-number half
  runs in `tenants-three.test.tsx`)
- T7 (Status: existing plus `serve.test.ts` and `tooling.test.ts`;
  deferred: apply then rollback restores the digest, sandbox same pack and
  seed same digest, because apply, rollback and the sandbox are not built)
- T8 (Status: existing; Where: `tenant-wps.test.ts`, engine and API tests)
- T9 (Status: existing; Where: `module-flags.test.ts`,
  `tenants-three.test.tsx`)
- T10 (Status: existing isolation tests plus
  `tenant-config-routes.test.ts`; the route sweep of 4.2 c is not built)
- T11 (Status: existing; Where: `tenant.test.ts`, `kernel-registry.test.ts`)

Step 14, the ratchet. In files outside `apps/web/src/demo`,
`packages/demo-data` and the i18n catalogues, text that names the client
as "the bank" or says "salary file" is read from the tenant's words when
it is shown (`apps/web/src/tenant/say.ts`; never at the top of a module,
a test pins it). Counts are in LEDGER 24ag.
