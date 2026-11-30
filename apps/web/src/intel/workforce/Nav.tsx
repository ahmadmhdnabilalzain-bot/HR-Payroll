import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { useWords } from "../../emirati/words";
import { isHr, isOffice, readsShared } from "./access";
import { Tabs } from "./parts";

/** The links between the module's pages, for the role looking. */
export function Nav(p: { current: string }) {
  const { state } = useDemo();
  const { t } = useLocale();
  const say = useWords();
  const who = { role: state.role, readOnly: state.readOnly };
  const on = state.intel.flags;
  return (
    <Tabs current={p.current} tabs={[
      { id: "whatif", label: t("swIntelGov.navWhatIf"),
        module: "intel.whatif",
        show: isOffice(who) && on["intel.whatif"] },
      { id: "emiratisation", label: t("swIntelGov.navEmiratisation"),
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
      { id: "merge", label: t("swIntelGov.navSandbox"),
        module: "intel.org-merge",
        show: isHr(who) && on["intel.org-merge"] },
      { id: "merge-shared", label: t("swIntelGov.navShared"),
        module: "intel.org-merge",
        show: readsShared(who) && on["intel.org-merge"] },
      { id: "equity", label: t("swIntelGov.navEquity"),
        module: "intel.pay-equity",
        show: isOffice(who) && on["intel.pay-equity"] },
      { id: "settings", label: t("swIntelGov.navSettings"), module: null,
        show: isHr(who) }]} />
  );
}
