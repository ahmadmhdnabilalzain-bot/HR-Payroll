# Module wiring map

Status: reference, written 30 Nov 2026 from the code on branch
`claude/build-modularity`. It is the companion to
`docs/specs/2026-11-30-commercial-modules-contract.md` (the rules). This
page says what is actually wired today. `apps/web/tests/unit/module-wiring-
doc.test.ts` fails when a registered module id, or a commercial id, is
missing from it, so add a row when you add a module.

Ruling (owner, 30 Nov 2026): the repository is the MASTER, with every
module built and ON. There are no module switches and no per-company
module setting. A client copy is a duplicate of the master from which
whole groups are deleted with `scripts/remove-module.mjs`; the groups
are data in `scripts/removal/<group>.json` (finance, payroll, sales,
inventory, procurement) and the steps are in
`docs/ops/new-client-fork.md`. Where this page says "off" it means
"deleted from that copy".

How to read it: a "module" is a folder with a `module.ts` under
`apps/web/src` (found by one glob in `kernel/registry.ts`). The grouping
below is editorial; only the ids are checked. Columns: Requires is the
hard `requires` list; Sectors is `all` when the manifest names no sector;
"same" means the folder or section equals the id. Sections are route
sections; Kinds is the number of item kinds; Slice says whether the module
owns a state slice.

## 1. Registered modules

### Core (shell, navigation, home, setup, shared plumbing)
| Id | Folder | Requires | Sectors | Sections | Kinds | Slice |
|---|---|---|---|---|---|---|
| `shell` | shell | - | all | s | - | - |
| `nav` | nav | - | all | - | - | - |
| `home` | home | - | all | home | - | - |
| `item` | item | - | all | item | 14 | - |
| `session` | session | - | all | - | - | - |
| `setup` | setup | - | all | setup | - | - |
| `setup-access` | setup/access | - | all | - | - | yes |
| `setup-auditor` | setup/auditor | - | all | - | - | yes |
| `setup-erp` | setup/erp | - | all | - | - | - |
| `uxflow` | ux/flow | - | all | - | - | yes |
| `uxpeople` | ux/people | - | all | - | - | - |
| `uxshell` | ux/shell | - | all | - | - | yes |
| `wiring` | wiring | - | all | - | - | - |
| `setup-more` | setup/more | - | all | - | - | yes |
| `setup-privacy` | setup/privacy | - | all | - | - | yes |
| `setup-rule-change` | setup/rule-change | - | all | - | - | yes |
| `setup-rules` | setup/rules | - | all | - | - | yes |
| `setup-structure` | setup/structure | - | all | - | - | - |
| `audit` | audit | - | all | - | - | yes |
| `tasks` | tasks | - | all | - | - | yes |
| `messages` | messages | - | all | messages | - | yes |
| `asks` | asks | - | all | - | - | yes |
| `docs` | docs | - | all | doc | - | yes |
| `docread` | docread | - | all | docread | - | yes |
| `me` | me | - | all | me | - | - |
| `me-policies` | me/policies | - | all | - | - | yes |
| `ops` | ops | - | all | - | - | - |
| `assist` | assist | - | all | same | - | yes |
| `connectors` | connectors | - | all | - | - | yes |
| `config-versions` | config-versions | - | all | same | - | - |
| `security-review` | security-review | - | all | same | - | - |
| `photo-privacy` | photo-privacy | - | all | same | - | yes |
| `monitor` | monitor | - | all | same | - | yes |
| `intranet` | intranet | - | all | same | - | yes |
| `devices` | devices | - | all | same | - | yes |
| `readersync` | readersync | - | all | readers | - | yes |
| `locationtrail` | locationtrail | - | hr, gm | trail | - | yes |
| `mileage` | mileage | - | hr, gm | mileage | - | yes |
| `streaks` | streaks | - | hr, gm | streaks | - | yes |
| `b6-switches` | b6 | - | hr, gm | b6 | - | - |
| `dataimport` | dataimport | - | all | dimport | - | yes |
| `calsync` | calsync | - | all | same | - | yes |
| `docgaps` | docgaps | - | all | same | - | yes |
| `insights` | insights | - | all | same | - | yes |
| `mailmerge` | mailmerge | - | all | same | - | yes |
| `messaging-channel` | messaging-channel | - | all | messaging | - | yes |
| `notify-cards` | notify/cards | - | all | same | - | yes |
| `notify-email` | notify/email | - | all | same | - | yes |
| `sso` | sso | - | all | same | - | yes |
| `directory-sync` | directory-sync | - | all | directory-sync | - | yes |
| `notice-channels` | notice-channels | - | all | notice-channels | - | yes |
| `esign-provider` | esign-provider | - | all | esign-provider | - | yes |
| `workflow` | workflow | - | all | same | - | yes |
| `reports-builder` | reports/builder | - | all | - | - | yes |
| `benchmarks` | benchmarks | - | all | same | - | yes |
| `wfhagent` | wfhagent | - | all | wfh-agent | - | yes |

### Finance
| Id | Folder | Requires | Sectors | Sections | Kinds | Slice |
|---|---|---|---|---|---|---|
| `ledger` | ledger | - | all | ledger | - | yes |
| `payables` | payables | - | all | payables | - | yes |
| `recon` | recon | - | all | - | - | yes |
| `reports` | reports | - | all | reports | - | - |
| `reports-ask` | reports/ask | - | all | - | - | - |
| `reports-checks` | reports/checks | - | all | - | - | yes |
| `reports-cost` | reports/cost | - | all | - | - | - |
| `reports-inspection` | reports/inspection | - | all | - | - | - |
| `reports-planning` | reports/planning | - | all | - | - | yes |
| `otherpay` | otherpay | - | all | otherpay | - | yes |
| `gexport` | gexport | - | all | - | - | yes |
| `books` | books | - | all | same | - | yes |
| `bankfeed` | bankfeed | - | all | - | - | yes |
| `bankchan` | bankchan | - | all | same | - | yes |
| `acct-split` | acct-split | - | all | - | - | - |
| `bank-status` | bankchan/status | - | none (off by default) | - | - | - |
| `einvoice` | einvoice | - | all | same | - | yes |
| `entities` | entities | - | all | same | - | yes |
| `accountant` | accountant | - | all | same | - | yes |
| `taxreturns` | taxreturns | - | all | same | - | yes |
| `billing` | billing | - | all | same | - | yes |
| `exppolicy` | exppolicy | - | all | same | - | yes |
| `gratacc` | gratacc | - | all | same | - | yes |
| `pension` | pension | - | all | - | - | yes |

### People and pay
| Id | Folder | Requires | Sectors | Sections | Kinds | Slice |
|---|---|---|---|---|---|---|
| `absence` | absence | - | all | absence | 1 | yes |
| `clock` | clock | - | all | - | 1 | yes |
| `emirati` | emirati | - | all | - | - | yes |
| `exitdocs` | exitdocs | - | all | exitdoc | - | yes |
| `hirepol` | hirepol | - | all | hirepol | - | yes |
| `hrflags` | hrflags | - | all | paypolicy | 1 | yes |
| `labour` | labour | - | sme | labour | 1 | yes |
| `leaveadv` | leaveadv | - | all | leaveadv | - | yes |
| `pay` | pay | - | all | - | - | yes |
| `pay-gate` | pay/gate | - | all | - | - | yes |
| `pay-more` | pay/more | - | all | - | - | yes |
| `pay-sandbox` | pay/sandbox | - | all | - | - | yes |
| `pay-variable` | pay/variable | - | all | - | - | yes |
| `payrun` | payrun | - | all | pay-run | - | yes |
| `people` | people | - | all | people | - | - |
| `people-appraisal` | people/appraisal | - | all | - | - | yes |
| `people-esign` | people/esign | - | all | - | - | yes |
| `people-exit` | people/exit | - | all | - | - | - |
| `people-expiry` | people/expiry | - | all | - | - | yes |
| `people-files` | people/files | - | all | - | - | yes |
| `people-hiring` | people/hiring | - | all | - | - | yes |
| `people-more` | people/more | - | all | - | - | yes |
| `people-moves` | people/moves | - | all | - | - | yes |
| `people-papers` | people/papers | - | all | - | - | yes |
| `people-referrals` | people/referrals | - | all | - | - | yes |
| `people-requests` | people/requests | - | all | - | - | yes |
| `people-safety` | people/safety | - | all | - | - | yes |
| `people-talent` | people/talent | - | all | - | - | - |
| `people-team` | people/team | - | all | - | - | yes |
| `people-verify` | people/verify | - | all | - | - | yes |
| `pro` | pro | - | all | pro | - | yes |
| `recruiting` | recruiting | - | all | - | 5 | yes |
| `resign` | resign | - | all | resign | 1 | yes |
| `shifts` | shifts | - | all | - | 4 | yes |
| `time` | time | - | all | time-off | - | yes |
| `time-finish` | time/finish | - | all | - | - | yes |
| `timeoff` | timeoff | - | all | - | - | yes |
| `warnings` | warnings | - | all | warnings | 1 | yes |
| `airticket` | airticket | - | all | same | - | yes |
| `attpay` | attpay | - | all | same | - | yes |
| `bulkexit` | bulkexit | - | all | same | - | yes |
| `compoff` | compoff | - | all | same | - | yes |
| `dayrules` | dayrules | - | all | same | - | yes |
| `dedbasis` | dedbasis | - | all | same | - | yes |
| `hirecost` | hirecost | - | all | same | - | yes |
| `loanask` | loanask | - | all | same | - | yes |
| `midmonth` | midmonth | - | all | same | - | yes |
| `partleave` | partleave | - | all | same | - | yes |
| `parttime` | parttime | - | all | same | - | yes |
| `pay-elements` | pay/elements | - | all | payelements | - | yes |
| `payhist` | payhist | - | all | same | - | yes |
| `peopleterms` | peopleterms | - | all | pterms | - | yes |
| `residency` | residency | - | all | same | - | yes |
| `resume` | resume | - | all | same | - | yes |
| `review360` | review360 | - | all | same | - | yes |
| `runkey` | runkey | - | all | same | - | yes |
| `schedule` | schedule | - | all | same | - | yes |
| `second-step` | second-step | - | all | same | - | yes |
| `selpay` | selpay | - | all | same | - | yes |
| `staffing` | staffing | - | all | same | - | yes |
| `suspension` | suspension | - | all | same | 1 | yes |
| `tempstaff` | tempstaff | - | all | same | 1 | yes |
| `learning` | learning | - | all | same | 1 | yes |
| `engage` | engage | - | all | same | - | yes |
| `meetings` | meetings | - | all | same | - | yes |
| `postings` | postings | - | all | careers | - | yes |

### Optional ideas (some name a sector; none has a switch)
| Id | Folder | Requires | Sectors | Sections | Kinds | Slice |
|---|---|---|---|---|---|---|
| `commissions` | commissions | - | insurer | commissions | 1 | yes |
| `sales-commission` | pay/commission | - | bank | - | - | - |
| `regulated-roles` | same | - | insurer | same | 1 | yes |
| `fleet` | fleet | - | all | fleet | 3 | yes |
| `okr` | okr | - | all | okr | 1 | yes |
| `it` | it | - | all | it | - | yes |
| `desk` | desk | - | all | desk | 1 | yes |
| `desk-building` | desk/building | desk | all | - | - | - |
| `desk-cashflow` | desk/cashflow | desk | all | - | - | - |
| `desk-ctflags` | desk/ctflags | desk | all | - | - | - |
| `desk-dupwork` | desk/dupwork | desk | all | - | - | - |
| `desk-focus` | desk/focus | desk | all | - | - | - |
| `desk-hiroi` | desk/hiroi | desk | all | - | - | - |
| `desk-ipleak` | desk/ipleak | desk | all | - | - | - |
| `desk-midday` | desk/midday | desk | all | - | - | - |
| `desk-policygap` | desk/policygap | desk | all | - | - | - |
| `desk-quota` | desk/quota | desk | all | - | - | - |
| `desk-remit` | desk/remit | desk | all | - | - | - |
| `desk-residence` | desk/residence | desk | all | - | - | - |
| `desk-space` | desk/space | desk | all | - | - | - |
| `labourrules` | labourrules | - | all | - | - | - |
| `setup-wps-route` | setup/wps-route | - | all | - | - | - |
| `talentx-assess` | talentx/assess | - | all | - | - | - |
| `talentx-payprop` | talentx/payprop | - | all | - | - | - |
| `talentx-devplan` | talentx/devplan | - | all | - | - | - |
| `talentx-succession` | talentx/succession | - | all | - | - | - |
| `talentx-switch` | talentx/switch | - | all | - | - | - |
| `perf-switches` | perf/switches | - | all | - | - | - |
| `perf-pip` | perf/pip | - | all | - | - | - |
| `perf-feedback` | perf/feedback | - | all | - | - | - |
| `perf-competency` | perf/competency | - | all | - | - | - |
| `perf-values` | perf/values | - | all | - | - | - |
| `finance-switch` | finswitch | - | all | fin-switch | - | yes |
| `filedrop` | filedrop | - | all | filedrop | - | yes |
| `einvx` | einvx | - | all | einvx | - | yes |
| `talentx-verify` | talentx/verify | - | all | - | - | - |
| `hireplus` | hireplus | - | all | hire-extras | - | - |
| `hirestages` | hirestages | - | all | hire-stages | - | - |
| `internaljobs` | internaljobs | - | all | internal-jobs | - | - |
| `jobboards` | jobboards | - | all | job-boards | - | - |
| `videomeet` | videomeet | - | all | - | - | - |
| `candtags` | candtags | - | all | - | - | - |
| `verifyorders` | verifyorders | - | all | verify-orders | - | - |
| `desk-access` | desk/access | desk | all | - | - | - |
| `desk-agency` | desk/agency | desk | all | - | - | - |
| `desk-asof` | desk/asof | desk | all | - | - | - |
| `desk-bonus` | desk/bonus | desk | all | - | - | - |
| `desk-concierge` | desk/concierge | desk | all | - | - | - |
| `desk-courier` | desk/courier | desk | all | - | - | - |
| `desk-cover` | desk/cover | desk | all | - | - | - |
| `desk-dates` | desk/dates | desk | all | - | - | - |
| `desk-equity` | desk/equity | desk | all | - | - | - |
| `desk-fuel` | desk/fuel | desk | all | - | - | - |
| `desk-landing` | desk/landing | desk | all | - | - | - |
| `desk-paste` | desk/paste | desk | all | - | - | - |
| `desk-safety` | desk/safety | desk | all | - | - | - |
| `desk-table` | desk/table | desk | all | - | - | - |
| `desk-trees` | desk/trees | desk | all | - | - | - |
| `desk-vendors` | desk/vendors | desk | all | - | - | - |
| `desk-week` | desk/week | desk | all | - | - | - |
| `intel` | intel | - | all | intel | - | - |
| `intel-governance` | intel/governance | - | all | - | 1 | yes |
| `intel-ops` | intel/ops | - | all | - | - | yes |
| `intel-pay` | intel/pay | - | all | intel-pay | - | yes |
| `intel-people` | intel/people | - | all | - | - | - |
| `intel-workforce` | intel/workforce | - | all | - | - | yes |

### Commercial (sold module by module, on in the master)
These six ids are listed in `COMMERCIAL_IDS`
(`apps/web/tests/unit/helpers/optional-ids.ts`). All six now have a
`module.ts`, a slice, an audit handler, Home notes and tasks, and one
nav area group named after the id. Owner ruling (30 Nov 2026): the repo
is the MASTER with everything built and ON; there are no module
switches and no sector gating (every row says `all`). A client copy is a
duplicate with groups deleted by `scripts/remove-module.mjs`
(`docs/ops/new-client-fork.md`). Groups: `sales` holds `crm` and `sales`;
`inventory` holds `stock`; `procurement` holds `purchase`. `assets` and
`budgets` are in no removal group yet (see section 5).

| Id | Folder | Requires | Sectors | Sections | Kinds | Slice |
|---|---|---|---|---|---|---|
| `crm` | crm | - | all | same | - | yes |
| `helpdesk` | helpdesk | - | all | same | - | yes |
| `sales` | sales | - | all | same | - | yes |
| `purchase` | purchase | `payables` | all | same | - | yes |
| `stock` | stock | - | all | same | - | yes |
| `contracts` | contracts | - | all | same | - | yes |
| `pos` | pos | - | all | same | - | yes |
| `assets` | assets | - | all | same | - | yes |
| `budgets` | budgets | - | all | same | - | yes |

Only `purchase` declares a hard `requires` (`payables`: the supplier
master, bills and payments are Payables' own). The other five declare
none; their need for the ledger is by reading it or by a posting hook,
and finance never imports them.

Careful: the registered id `sales-commission` (`pay/commission`) is the
bank's sales-staff commission pay screen. It is not the commercial `sales`
module and does not satisfy it.

### Pipeline, projects and connector modules
Not commercial ids. `switch` means the Setup switch (feature-switch)
decides whether the module is on; `preboarding`, `candidateportal` and
`benefits` use that same switch. `forecast` and `demo-connectors` reach
the sales pipeline only through `kernel/opp-port.ts` (the port that
`crm/module.ts` wires in `install()`), never by importing its folder.

| Id | Folder | Requires | Sectors | Sections | Kinds | Slice |
|---|---|---|---|---|---|---|
| `projects` | projects | - | switch | same | - | yes |
| `forecast` | forecast | - | switch | same | - | - |
| `demo-connectors` | demo-connectors | `tasks` | switch | same | - | yes |
| `preboarding` | preboarding | - | switch | same | - | yes |
| `candidateportal` | candidateportal | - | switch | `candidate` | - | yes |
| `benefits` | benefits | - | switch | same | - | yes |
| `feature-switch` | feature-switch | - | always on | `setup` | - | yes |
| `setup-security-ip` | setup/security | - | switch | - | - | yes |

`setup-security-ip` (setup/security) wires four Setup security pages: the
IP allow-list, mobile-code sign-in, support access and UAE Pass sign-in.
Each has a Feature switch, off by default, so its pages stay hidden.

## 2. Cross-module links that exist today

### 2.1 Imports between module folders
The import boundary test (`tests/unit/module-boundary.test.ts`) holds the
rules: core never imports an optional module, and optional modules meet
only in a `ports.ts`. What the code really does, in prose:

- Finance side. `ledger` imports `payables` (supplier journals,
  `ledger/supplier.ts`), `otherpay` (`ledger/sources.ts`), `gexport` (the
  export page and the period line), `asks` (claims), `recon`, `pay`,
  `payrun` and `shell`. `payables` imports `payrun`, `docread`, `shell`
  and `home`. `recon` imports `pay`, `payrun`, `otherpay`, `ledger` and
  `shell`. `otherpay` imports `payrun`, `recon`, `payables`, `ledger`
  and `home`. `reports` imports `people`. These are all core to core, so
  they are allowed; they also mean ledger, payables, recon and otherpay
  go together in practice.
- Pay and people. `pay`, `payrun`, `people` and its sub-folders import
  each other, `reports`, `recon`, `ledger`, `docs`, `pdf`, `home` and
  `shell`. `exitdocs` and `leaveadv` reach into `pay`, `payrun` and
  `otherpay`.
- Core to leaf, and why. `shell` imports `okr` (`CompanyStatus.tsx` shows
  objective health on the status strip), `intel`, `messages`, `asks`,
  `payables` (`shell/records.ts` gives search the payables records),
  `reports`, `people`, `time` and `home`. The shell is the one place that
  gathers a line from every area, so it reads those areas directly instead
  of through a port. `item` imports `okr`, `recruiting`, `messages`, `docs`
  and `asks` because the item page resolves links to their records.
  `nav` imports `intel` and `shell`. `home` imports `people`, `timeoff`,
  `payrun`, `pay`, `reports`, `me` and `clock`.
- Optional to optional. The boundary test finds none outside a `ports.ts`.
- The known core to optional exceptions (`KNOWN_EXCEPTIONS`): `desk/fuel`
  reads `fleet`; `intel/governance` (two files) and `intel/ops/oneone.ts`
  read `okr`; `item/resolve-work.ts` and `nav/areas/okr.ts` hold okr
  code; `nav/areas/fleet.ts` holds fleet code; `shell/CompanyStatus.tsx`
  reads `okr`. The list can only shrink.
- Commercial ids. Core imports a commercial folder in two places only:
  `ledger/books.ts` imports `sales/postings`, `stock/postings`,
  `pos/postings` and `assets/postings` (the posting hook, allowed by
  the boundary test),
  and `shell/records.ts` imports `sales/records` for the palette. Of the
  six, `purchase` reads `payables` (its hard need) and every one reads
  the ledger or `payrun` for shared helpers. `crm`, `purchase` and
  `stock` meet other modules only through their `ports.ts`.

### 2.2 Item resolvers
A module that adds item kinds also adds a resolver for each (the registry
throws if a kind has none, or a resolver has no kind). Item kinds are owned
by: `item` (14 core kinds: pay issue, decision, expiry, request, letter,
task, notification, government letter, anomaly, hiring request, leave,
expense, overtime, document), `absence`, `clock`, `commissions`, `desk`,
`fleet` (3), `hrflags`, `intel-governance`, `labour`, `okr`, `recruiting`
(5), `regulated-roles`, `resign`, `shifts` (4) and `warnings`. `ledger`
and `payables` own sections but no item kinds.

### 2.3 Audit handlers
Each audit handler names the action types it writes a line for; the
registry refuses two owners of one type. Modules with an audit handler:
those whose table row has a slice and an action of their own, including
`ledger` (`ledger-log`), `payables` (all payables actions), `otherpay`,
`payrun`, `recon`, `resign`, `fleet`, `okr`, `recruiting`, `shifts`,
`warnings`, `people-appraisal` (two) and `gexport`. A module with a slice
but no audit handler writes no audit line for its actions.

### 2.4 Shared masters
- Supplier master: `payables` (`payables/model.ts`, `Supplier`, with its
  seed). `purchase` reads it through `payables/*` imports and the
  Payables port in `purchase/ports.ts`; it never copies it.
- Customer master: `sales` (`sales/model.ts`, customers, with
  `sales/seed.ts`). `crm` creates a customer only through its sales
  port; when sales is deleted it keeps a small fallback record in its
  own state.
- Item master: `stock` (items and places). `purchase` knows an item only
  through the stock port.
- Employee master: `people`, through the demo data (`DemoData.employees()`
  and the people folder). Pay, time, leave and the rest read it.

### 2.5 Posting sources: what the ledger derives journals from
Journals come from `ledger/derive.ts` (`buildLedger(Sources)`), fed by
`ledger/sources.ts` (`sourcesOf`). The sources are all derived from the
owner module's own state, so taking a step back removes its journal:

| Source key | What it posts | Read from |
|---|---|---|
| `pay-run` | the month's payroll journal | pay lines of the run |
| `salary-file` | release of net pay | pay run flow (file paid) |
| `stmt-match` | statement matched to the file | recon |
| `final-settlement` | leavers' settlements | pay settlements |
| `expense-claim` | claims signed off | `ledger/claims.ts` |
| `expense-paid` | claims repaid with the file | claims, file paid |
| `other-payment` | Other payments, series OP | `otherpay/events.ts` |
| `other-payment` | bulk exit settlements | `bulkexit/events.ts` |
| `supplier` | bills booked, batches paid, matched | `payables` events |
| `supplier` | the module hooks (below) | `addPostingHook` |
| `books` | sales, stock and asset journals | `ledger/books.ts` |
| gratuity | gratuity accrual | `gratacc/ledger.ts` |
| `manual`, `reversal` | people's own journals and reversals | ledger log |

### 2.6 The posting hooks
Two routes exist, both plain data and both stable by id.

1. `ledger/books.ts` (`booksPostings(state, mode)`) is the one place the
   ledger reads the commercial modules. It imports only
   `sales/postings` (invoice `sales-invoice`, credit note
   `sales-credit-note`, receipt `sales-receipt`), `stock/postings`
   (one journal per movement) and `assets/postings` (acquisition, runs,
   disposal). Each returns `BooksPosting[]`: an `OtherPosting` (`id`,
   `date`, `by`, `detail`, `lines` in bigint fils) plus `source`
   (`sales`, `stock` or `assets`) and its own `ruleId`, which
   `derive.ts` copies onto the journal. They land in `Sources.books`.
   The boundary test allows only `<module>/postings` imports there.
2. `addPostingHook(fn)` in `ledger/sources.ts`: a module calls it at
   load with a function that reads its own state; results join
   `Sources.supplier`. `books` uses it for `books/payx/postings`.
   Nothing registers `purchasePostings` yet: `purchase/postings.ts`
   (goods received not billed, Dr the line account, Cr 2020) is used by
   the purchase pages for display, and its journals do not reach the
   ledger until a hook line is added. The procurement removal group
   already strips that line if it is added.

`crm` and `budgets` post nothing. `budgets` only reads the ledger
(`budgets/actuals.ts`, `useReport.ts`) for actual against plan.

### 2.7 Ports
Declared by the contract (section 1.3); the `sales` pairs are not
built, as sales has no `ports.ts`:

| Module | Other | When the other is off |
|---|---|---|
| `sales` | `stock` | lines are not checked against stock |
| `sales` | `crm` | customers are created by hand |
| `crm` | `sales` | a won deal makes no customer or invoice draft |
| `purchase` | `stock` | a goods receipt makes no stock movement |
| `stock` | `purchase` | stock comes in by manual movement |

Built from the code (each file is the only place its module meets the
others, with a fallback when the other side is absent):

| Module | Port | Fallback when the other side is deleted |
|---|---|---|
| `crm` | `SalesPort` (`setSalesPort`) | keeps its own customer and draft |
| `crm` | `StockPort` (`setStockPort`) | quote lines are not checked |
| `purchase` | `payablesPort()` | order closes at receipt, no bill |
| `purchase` | `stockPort()` (`provideStock`) | no movement, expense account |
| `stock` | `PurchasePort` (`setPurchasePort`) | `NO_PURCHASE`: no incoming |

Existing `ports.ts` files: `clock/ports.ts` (camera, place and file
service for a clock event, so tests pass fakes), `crm/ports.ts`,
`purchase/ports.ts` and `stock/ports.ts`. `sales`, `assets` and
`budgets` have none. No `set...Port` or `provideStock` call exists
outside the ports files yet, so today every port runs on its fallback
except the purchase to payables one, which follows `enabled()`.

### 2.8 Notes, tasks and tiles on Home
Providers take the "module is on" test.
Notes (inbox rows): `absence`, `assets`, `budgets`, `crm`, `purchase`,
`sales`, `stock`, `asks`, `fleet`, `gexport`, `hrflags`,
`it`, `leaveadv`, `ledger`, `messages`, `okr`, `otherpay`, `payables`,
`payrun`, `people-appraisal`, `people-expiry`, `people-hiring`,
`people-more`, `people-requests`, `recruiting`, `resign`, `shifts`,
`tasks`, `timeoff`, `warnings`. Tasks: `absence`, `assets`, `budgets`,
`crm`, `purchase`, `sales`,
`stock`, `asks`, `emirati`,
`exitdocs`, `gexport`, `hirepol`, `hrflags`, `leaveadv`, `ledger`,
`otherpay`, `pay`, `payables`, `payrun`, `people-expiry`, `people-hiring`,
`people-more`, `recruiting`, `resign`, `warnings`. Tiles (board cards):
`commissions`, `regulated-roles`, `resign`. `pro` adds one complete inbox
row (a tail note).

### 2.9 Navigation areas per module
Each module returns area groups (group name = a legacy order key). Groups
by owner: `ledger` (ledger), `payables` (payables), `recon` (recon),
`reports` and its five sub-modules (reports, ask, checks, cost,
audit-room, planning), `intel*` (intel, intel-ops, intel-pay,
intel-workforce, intel-people), `people*` (people-team, people-moves,
people-talent and the rest), `pay` (pay, payroll-extras), `pay-variable`,
`crm`, `sales`, `purchase`, `stock`, `assets`, `budgets` (one group
each, named for the module), `sales-commission` (pay-commission),
`setup*`, `desk-*` (one group each),
`nav` (core, sweep-pay, sweep-people), `ops` (operations), `me` (home-me).
`home`, `item`, `session`, `shell`, `intel` (parent), `people` (parent),
`setup` (parent), `desk` (parent) own routes but no area group.

## 3. What happens when a commercial module is deleted
Rule: a deleted module adds no nav entry, command, Home row or tile, and
nothing else imports it. The ports in 2.7 are the designed fallbacks.

- `crm` deleted: sales loses only "customer from a won deal"; customers
  are made by hand. Quotes, invoices and receipts are untouched.
- `sales` deleted: no customer master, invoices or receipts, and
  `ledger/books.ts` loses its sales line (one line, stripped by the
  kit). CRM keeps its own customer record; a won deal makes no draft.
- `purchase` deleted: no purchase orders or receipts. The supplier master
  and bills stay in `payables`. Stock sees `NO_PURCHASE`.
- `stock` deleted: no movements or checks; `ledger/books.ts` loses its
  stock line. Sales lines and purchase receipts go unchecked.
- `assets` deleted: no register or depreciation journals; its books
  line goes. The ledger is unaffected otherwise.
- `budgets` deleted: no budget lines or actual-versus-budget views.
  Reports are unaffected.

Removal is run on the client copy with `scripts/remove-module.mjs`; the
dependency check is `needs` in each group file (a group that another
needs takes its dependents with it). Inside one copy the manifest check
(`validateManifests`, `dependencyProblems`) still refuses a module whose
`requires` is missing.

## 4. How to add a module
A module is one folder under `apps/web/src/<name>/` with a `module.ts`
(`defineModule`: id, `requires` for hard needs only, `sectors`, sections,
item kinds, slices, areas, resolvers, audit, notes, tasks, tiles), a
`module.ui.tsx` and its own screens. It reaches another optional module
only through a typed port in its own `ports.ts` with a working fallback,
and it states what happened in money as plain `OtherPosting` data from a
`postings.ts`. It ships ON in the master, and a commercial one is listed in
`COMMERCIAL_IDS` and given a removal group.

Checklist:
1. `module.ts` with the id, `requires` (hard needs only) and a `title`.
2. Register new state, sections, item kinds and area ids in
   `tests/unit/kernel-registry.test.ts` (`ADDED`).
3. Register the new state slice in `tests/unit/module-state.test.ts`
   (`REVIEWED`).
4. Add its pages to an e2e shard in `apps/web/scripts/e2e-shards.mjs`.
5. Ports with a fallback in `ports.ts`, each tested with the other module
   on and off; add the pair to `COMMERCIAL_PORTS` if commercial.
6. `postings.ts` exporting `<module>Postings(state, mode)` if it moves
   money; the ledger reads it from `ledger/books.ts` or `addPostingHook`
   (section 2.6).
7. No switch: leave `sectors` out; add the folder to a group in
   `scripts/removal/` so a client copy can delete it.
8. Add its id to `COMMERCIAL_IDS` only if it is commercial.
9. Add a row to section 1 of this page.

The `wiring` module holds the adapters between the commercial modules
(see docs/specs/module-wiring-map.md); the boundary test lets files in
`apps/web/src/wiring/` import optional modules and fails if anything
outside it imports an adapter.

## 5. Honest gaps
- `assets` and `budgets` are in no `scripts/removal/` group yet, so a
  client copy cannot delete them with the kit until one is added.
- `purchase` journals are not hooked into the ledger (2.6); the ports
  `set...Port` and `provideStock` are not called anywhere, so crm and
  stock run on their fallbacks until the controller wires them.
- `sales` has no `ports.ts`: crm reaches it through its own port, and
  `shell/records.ts` imports `sales/records` directly.
- Adding a posting source still means a line in `ledger/books.ts` or a
  hook call; there is no registry of posting sources.
- Core to optional imports remain for `okr` and `fleet` (the exceptions
  in 2.1); each needs a port or a move into the module's own folder.
- The shell reads many areas directly (2.1), so removing a core-adjacent
  folder such as `okr` or `payables` still needs shell edits.
- Audit and Home provider lists in 2.3 and 2.8 were read from the code on
  the date above and can drift; the module table is the checked part.
