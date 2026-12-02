import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { annualNow, requestRows, usedHalves } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { dayCountText } from "../people/words";
import { FilterList } from "../ui/templates";
import { Card } from "../ui/kit";
import css from "./TimeList.module.css";
import { useWho } from "./shared";

/** T04, Leave balances: everyone's annual days left (LF). */
export function Balances() {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const who = useWho();
  const rows = requestRows(data, state);
  const ids = data.people.people().filter((x) => who.visible.has(x.id) &&
    x.status !== "left").map((x) => x.id);
  const days = (h: number): string => dayCountText(h / 2, t, who.lang);
  const left = (id: string): number | null =>
    annualNow(data, state, id)?.availableDays ?? null;
  return (
    <Card pad="none" container className={css.card}>
    <FilterList title={t("swShifts.blTitle")}
      lede={t("swShifts.blLede")}
      rows={ids} rowKey={(id) => id}
      searchText={(id) => `${who.name(id)} ${who.jobOf(id)}`}
      rowHref={(id) => hrefOf("people", id)}
      segments={[
        { id: "all", label: t("swShifts.blSegActive"),
          match: () => true },
        { id: "low", label: t("swShifts.blSegLow"), match: (id) =>
          (left(id) ?? 99) < 5 },
      ]}
      columns={[
        { key: "n", label: t("swShifts.blColPerson"),
          render: (id) => who.name(id) },
        { key: "a", label: t("swShifts.blColAnnual"), end: true,
          render: (id) => {
          const v = left(id);
          return v === null ? t("swShifts.blNotJoined") : days(v * 2);
        } },
        { key: "s", label: t("swShifts.blColSick"), end: true, render: (id) =>
          days(usedHalves(rows, id, "lt-sick")) },
        { key: "u", label: t("swShifts.blColUnpaid"), end: true, render: (id) =>
          days(usedHalves(rows, id, "lt-unpaid")) },
      ]}
      empty={t("swShifts.blEmpty")} />
    </Card>
  );
}
