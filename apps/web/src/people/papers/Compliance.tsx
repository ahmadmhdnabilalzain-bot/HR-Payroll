import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import { FilterList } from "../../ui/templates";
import { complianceRows } from "./model";
import { Stack, Status } from "./Status";
import { usePapers } from "./usePapers";

/** P43: what needs attention across papers and rules, with a way in. */
export function Compliance() {
  const p = usePapers();
  const { t } = useLocale();
  const rows = complianceRows(p.data, p.state);
  return (
    <FilterList title={t("swRequests.compTitle")}
      lede={t("swRequests.compLede")}
      rows={rows} rowKey={(r) => r.id}
      rowHref={(r) => hrefOf(...r.href)}
      segments={[
        { id: "check", label: t("swRequests.compNeedsAttention"),
          match: (r) =>
          r.attention },
        { id: "all", label: t("swRequests.segAll"), match: () => true },
      ]}
      columns={[
        { key: "a", label: t("swRequests.compColArea"), render: (r) => (
          <Stack main={r.area} sub={r.finding} />) },
        { key: "s", label: t("swRequests.colStatus"), render: (r) => (
          <Status word={r.word} tone={r.tone} />) },
      ]}
      empty={t("swRequests.compEmpty")} />
  );
}
