import { describe, expect, it } from "vitest";
import { filesUnder, readWeb } from "../helpers/files";

/**
 * A module-level variable survives a hash change and dies with a page
 * load, so nothing the demo's story depends on may live in one: the
 * story is the store (kept per company in demo/persist.ts). Every file
 * that holds one is listed here with why it is safe; a new one fails
 * this test until someone has read it and added it.
 */
const REVIEWED: Record<string, string> = {
  // Loader caches: the promise or value of a lazily imported data
  // chunk, built from the packages, never from the story.
  "src/absence/load.ts": "loader cache",
  "src/demo/live-explain-load.ts": "loader cache",
  "src/pay/load.ts": "loader cache",
  "src/payrun/serverResult.ts": "memo of a pure computation on fixed " +
    "sample records",
  "src/pay/more/load.ts": "loader cache",
  "src/pay/elements/load.ts": "loader cache",
  "src/pay/sandbox/load.ts": "loader cache",
  "src/pay/variable/load.ts": "loader cache",
  "src/payfx/load.ts": "loader cache",
  "src/purchase/ports.ts": "the stock port the stock module hands over " +
    "at load; a wiring seam, never the story's data",
  "src/people/referrals/load.ts": "loader cache",
  "src/reports/cost/load.ts": "loader cache",
  "src/reports/inspection/load.ts": "loader cache",
  "src/reports/load.ts": "loader cache",
  "src/reports/more/load.ts": "loader cache",
  "src/reports/planning/load.ts": "loader cache",
  "src/setup/access/useAccess.ts": "loader cache",
  "src/setup/erp/load.ts": "loader cache",
  "src/setup/more/load.ts": "loader cache",
  "src/setup/privacy/load.ts": "loader cache",
  "src/setup/rule-change/load.ts": "loader cache",
  "src/setup/rules/data.ts": "built once from the rule packs",
  "src/setup/structure/useStructure.ts": "loader cache",
  "src/desk/pages.ts": "list of pages, built once",
  "src/budgets/missing.ts": "the report page's list of lines over the " +
    "threshold, tied to the budgets and rule it came from; reasons are " +
    "read fresh from the state",
  "src/desk/bonus/basic.ts": "basic pay from the demo company, read only",
  "src/kernel/registry.ts": "the module registry, built once",
  "src/kernel/ui.ts": "the module screens, built once",
  "src/demo/prefetch.ts": "a started flag for chunk prefetch",
  "src/people/appraisal/exportRows.ts": "spreadsheet writer, loaded once",
  // The tenant is read from the address when the page loads; changing
  // `?tenant=` is a new page load, so these start again.
  "src/tenant/tenant.ts": "the tenant, read from the address at load",
  "src/intel/governance/modules.ts": "module flags, from the address",
  "src/intel/workforce/flags.ts": "module flags, from the tenant",
  // The kept story itself (per company, with a last-load marker).
  "src/demo/persist.ts": "write timer and last copy, per page load",
  // Display only: motion, scroll, focus and one-shot hints.
  "src/ui/Rolling.tsx": "motion counter",
  "src/ui/routeMotion.ts": "motion counter",
  "src/ui/maskWidth.ts": "a figure's last shown width, for its mask",
  "src/shell/openedBy.ts": "whether the last press was a key",
  "src/ui/templates/listMotion.ts": "motion hand-over between pages",
  "src/home/today/listExplainLoad.ts": "loader cache",
  "src/home/Approvals.tsx": "a flash timer",
  "src/nav/indexStore.ts": "which index sheet is open, one at a time",
  "src/shell/tabs/dirty.ts": "the unsaved-entry flag and its listeners",
  "src/shell/groupTabs.ts": "the group last opened from a panel",
  "src/shell/actions/host.ts": "the open action panel, one at a time",
  "src/shell/actions/usePaletteActions.ts": "a ready flag",
  "src/session/since.ts": "when sign-in began, if storage is blocked",
  // Id counters: each id also carries the length of the kept list, so
  // a counter that restarts at a reload cannot repeat a kept id.
  "src/docread/useDocread.ts": "id counter, with a random part",
  "src/people/appraisal/record.ts": "id counter, with the list length",
  // The file was downloaded in this visit (a display hint): that the
  // file is issued is the store's (runFlow.file), kept with the story.
  "src/payrun/PayStep.tsx": "download time, display only",
  // The Arabic PDF writer: the fonts loaded once from bundled data, and
  // the active typesetter for the one file being built (set and cleared
  // inside one synchronous build). Neither reads the story.
  "src/pdf/engine/arabic/fonts.ts": "font cache, loaded once",
  "src/pdf/engine/arabic/registry.ts": "font cache, set once",
  "src/pdf/engine/layout.ts": "typesetter for one synchronous build",
  // The purchase port wiring: set once when purchase loads (or never),
  // never read from the story; the fallback stands in while unset.
  "src/stock/ports.ts": "port wiring, set once at module load",
  // A memo keyed by the data and the log it read.
  "src/okr/store.ts": "memo keyed by what it reads",
  "src/wiring/purchase-stock-items.ts": "stock item ids seen, a grow-only " +
    "set the purchase port reads (advice, never a posting)",
  "src/wiring/stock-sales.adapter.ts": "the last state seen, read by the " +
    "CRM stock advice port only",
  "src/crm/ports.ts": "the sales and stock ports, set once at wiring",
  "src/contracts/ports.ts": "the documents, CRM, purchase and supplier " +
    "ports, set once at wiring; the fallbacks stand in while unset",
  "src/pos/ports.ts": "the stock port and the demo card terminal, set " +
    "once at wiring; a seam, never the story's data",
};

describe("module-level state", () => {
  it("every file that holds some has been reviewed", () => {
    const files = filesUnder("src", [".ts", ".tsx"])
      .filter((f) => !f.startsWith("src/demo/data/"))
      .filter((f) => /^(let|var) /m.test(readWeb(f)));
    expect(files.filter((f) => REVIEWED[f] === undefined)).toEqual([]);
  });

  it("the list holds no file that no longer has any", () => {
    const stale = Object.keys(REVIEWED).filter((f) =>
      !/^(let|var) /m.test(readWeb(f)));
    expect(stale).toEqual([]);
  });
});
