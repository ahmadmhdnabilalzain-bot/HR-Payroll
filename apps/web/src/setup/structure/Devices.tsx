import { AttendanceNoticeWording } from "../../clock/AttendanceNotice";
import { useLocale } from "../../i18n/LocaleProvider";
import { FilterList } from "../../ui/templates";
import type { StructureData } from "./data";
import { Status } from "./ui";

/**
 * S18: the readers and phones that feed attendance. Under the list, the
 * attendance notice's drafting note (HR and IT only).
 */
export function Devices(p: { d: StructureData }) {
  const { t } = useLocale();
  return (
    <>
      <FilterList title={t("swSetup.dvTitle")}
        lede={t("swSetup.dvLede")}
        rows={p.d.devices} rowKey={(x) => x.id}
        searchText={(x) => `${x.label} ${x.display.where}`}
        segments={[{ id: "all", label: t("swSetup.shAll"), match: () => true },
          { id: "reader", label: t("swSetup.dvReaders"),
            match: (x) => x.kind === "reader" },
          { id: "phone", label: t("swSetup.dvPhones"),
            match: (x) => x.kind === "phone" },
          { id: "match", label: t("swSetup.dvToMatch"),
            match: (x) => x.unmatched > 0 }]}
        columns={[
          { key: "n", label: t("swSetup.dvColDevice"),
            render: (x) => x.label },
          { key: "w", label: t("swSetup.dvColWhere"),
            render: (x) => x.display.where },
          { key: "l", label: t("swSetup.dvColLast"),
            render: (x) => x.display.lastPunch },
          { key: "t", label: t("swSetup.dvColToday"), render: (x) => (
            <Status tone={x.unmatched > 0 ? "warn" : "ok"}>
              {t("swSetup.dvTodayN", { today: x.punchesToday,
                match: x.unmatched })}</Status>) }]}
        empty={t("swSetup.dvEmpty")} />
      <AttendanceNoticeWording />
    </>
  );
}
