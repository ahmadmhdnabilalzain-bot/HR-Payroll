import { describe, expect, it } from "vitest";
import { filesUnder, readWeb } from "../helpers/files";

/**
 * A module-level variable survives a hash change and dies with a page
 * load, so nothing the demo's story depends on may live in one: the
 * story is the store (kept per company in demo/persist.ts). Every file
 * that holds one is listed here with why it is safe; a new one fails
 * this test until someone has read it and added it.
 */
const CENTRAL: Record<string, string> = {
  // Loader caches: the promise or value of a lazily imported data
  // chunk, built from the packages, never from the story.
  "src/demo/live-explain-load.ts": "loader cache",
  "src/payfx/load.ts": "loader cache",
  "src/setup/access/useAccess.ts": "loader cache",
  "src/setup/erp/load.ts": "loader cache",
  "src/setup/more/load.ts": "loader cache",
  "src/setup/privacy/load.ts": "loader cache",
  "src/setup/rule-change/load.ts": "loader cache",
  "src/setup/rules/data.ts": "built once from the rule packs",
  "src/setup/structure/useStructure.ts": "loader cache",
  "src/kernel/registry.ts": "the module registry, built once",
  "src/feature-switch/mirror.ts": "switch mirror, written by the switch " +
    "reducer (as talentx mirror.ts)",
  // The Engagement extras' switch mirror: written by the switch reducer
  // from the story (as talentx/switch/mirror.ts does), read by the nav.
  "src/engage/xtra/mirror.ts": "the extras' switches, mirrored from state",
  "src/kernel/ui.ts": "the module screens, built once",
  "src/kernel/opp-port.ts": "the pipeline port: wired once by the crm " +
    "module, and a scope that lasts only inside one call",
  "src/demo/prefetch.ts": "a started flag for chunk prefetch",
  // The tenant is read from the address when the page loads; changing
  // `?tenant=` is a new page load, so these start again.
  "src/tenant/tenant.ts": "the tenant, read from the address at load",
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
  // The file was downloaded in this visit (a display hint): that the
  // file is issued is the store's (runFlow.file), kept with the story.
  // The Arabic PDF writer: the fonts loaded once from bundled data, and
  // the active typesetter for the one file being built (set and cleared
  // inside one synchronous build). Neither reads the story.
  "src/pdf/engine/arabic/fonts.ts": "font cache, loaded once",
  "src/pdf/engine/arabic/registry.ts": "font cache, set once",
  "src/pdf/engine/layout.ts": "typesetter for one synchronous build",
  // The purchase port wiring: set once when purchase loads (or never),
  // never read from the story; the fallback stands in while unset.
  // A memo keyed by the data and the log it read.
  "src/wiring/purchase-stock-items.ts": "stock item ids seen, a grow-only " +
    "set the purchase port reads (advice, never a posting)",
  "src/wiring/crm-helpdesk.adapter.ts": "the last CRM state its effect " +
    "saw, read by the helpdesk customer lookup port (advice only)",
  "src/wiring/stock-sales.adapter.ts": "the last state seen, read by the " +
    "CRM stock advice port only",
};

/**
 * A module that holds module-level state lists it in `state.reviewed.ts`
 * in its own folder (found by glob), so a new module edits no shared file
 * and a deleted folder takes its entries with it. What sits above is the
 * core's: files that belong to no removable module.
 */
const OWN = import.meta.glob<{ default: Record<string, string> }>(
  "../../src/**/state.reviewed.ts", { eager: true });
const REVIEWED: Record<string, string> = { ...CENTRAL };
for (const m of Object.values(OWN)) Object.assign(REVIEWED, m.default);

describe("module-level state", () => {
  it("no file is listed centrally and by a module", () => {
    const own = Object.values(OWN).flatMap((m) => Object.keys(m.default));
    expect(own.filter((f) => CENTRAL[f] !== undefined)).toEqual([]);
    expect(own.filter((f, i) => own.indexOf(f) !== i)).toEqual([]);
  });

  it("a module lists only files inside its own folder", () => {
    for (const [file, m] of Object.entries(OWN)) {
      const dir = file.replace("../../", "").replace("state.reviewed.ts", "");
      expect(Object.keys(m.default).filter((f) => !f.startsWith(dir)), file)
        .toEqual([]);
    }
  });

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
