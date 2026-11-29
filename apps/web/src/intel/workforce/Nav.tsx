import { useDemo } from "../../demo/state";
import { useWords } from "../../emirati/words";
import { isHr, isOffice, readsShared } from "./access";
import { Tabs } from "./parts";

/** The links between the module's pages, for the role looking. */
export function Nav(p: { current: string }) {
  const { state } = useDemo();
  const say = useWords();
  const who = { role: state.role, readOnly: state.readOnly };
  const on = state.intel.flags;
  return (
    <Tabs current={p.current} tabs={[
      { id: "whatif", label: "What-if", module: "intel.whatif",
        show: isOffice(who) && on["intel.whatif"] },
      { id: "emiratisation", label: "Emiratisation",
        module: "intel.emiratisation",
        show: isOffice(who) && on["intel.emiratisation"] },
      { id: "emirati-records", label: say("nav.records"),
        module: "intel.emiratisation",
        show: isOffice(who) && on["intel.emiratisation"] },
      { id: "nafis", label: say("nav.nafis"),
        module: "intel.emiratisation",
        show: isOffice(who) && on["intel.emiratisation"] },
      { id: "pension", label: say("nav.pension"),
        module: "intel.emiratisation",
        show: isOffice(who) && on["intel.emiratisation"] },
      { id: "merge", label: "Structure sandbox", module: "intel.org-merge",
        show: isHr(who) && on["intel.org-merge"] },
      { id: "merge-shared", label: "Shared drafts",
        module: "intel.org-merge",
        show: readsShared(who) && on["intel.org-merge"] },
      { id: "equity", label: "Pay equity", module: "intel.pay-equity",
        show: isOffice(who) && on["intel.pay-equity"] },
      { id: "settings", label: "Settings", module: null,
        show: isHr(who) }]} />
  );
}
