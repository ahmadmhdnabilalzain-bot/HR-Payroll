import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import { FilterList } from "../../ui/templates";
import { Stack, Status } from "./Status";
import { usePapers } from "./usePapers";

/**
 * P44: who is in the national pension question. Nothing is computed:
 * which fund covers UAE nationals in Abu Dhabi is not confirmed, so
 * the page lists the people and says so, with no amounts.
 */
export function Pension() {
  const p = usePapers();
  const { t } = useLocale();
  const rows = p.data.people.people().filter((x) => x.status !== "left");
  return (
    <FilterList title={t("swRequests.penTitle")}
      lede={t("swRequests.penLede", { basis: p.data.basis().pension[p.lang]
        .replace(" Not included in this figure.", "") })}
      rows={rows} rowKey={(x) => x.id}
      searchText={(x) => `${x.name[p.lang]} ${x.nationality}`}
      rowHref={(x) => hrefOf("people", x.id)}
      segments={[
        { id: "nat", label: t("swRequests.penSegNationals"),
          match: (x) => x.uaeNational },
        { id: "other", label: t("swRequests.penSegOthers"),
          match: (x) => !x.uaeNational },
        { id: "all", label: t("swRequests.segAll"), match: () => true },
      ]}
      columns={[
        { key: "n", label: t("swRequests.colPerson"), render: (x) => (
          <Stack main={x.name[p.lang]} sub={x.role[p.lang]} />) },
        { key: "c", label: t("swRequests.colNationality"), render: (x) =>
          new Intl.DisplayNames(["en"], { type: "region" })
            .of(x.nationality) ?? x.nationality },
        { key: "p", label: t("swRequests.penColPension"), render: (x) => (
          <Status word={x.uaeNational ? t("swRequests.penNotComputed")
            : t("swRequests.penNotNational")}
            tone={x.uaeNational ? "warn" : "quiet"} />) },
      ]}
      empty={t("swRequests.penEmpty")} />
  );
}
