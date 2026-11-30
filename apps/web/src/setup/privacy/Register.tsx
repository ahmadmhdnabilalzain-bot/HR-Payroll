import { useLocale } from "../../i18n/LocaleProvider";
import type { PrivacyCategory } from "./source";
import { FilterList, type ListColumn } from "../../ui/templates";
import { Status, monthsText, usePrivacyView } from "./common";
import { handlingOf } from "./removal-data";
import { useSay } from "./removal-words";
import s from "./privacy.module.css";

/** S26: the personal data kept, why, for how long, who can see it.
 * While removal on request is on (24dc), each kind also says what a
 * removal does to it. */
export function Register() {
  const v = usePrivacyView();
  const say = useSay();
  const { t } = useLocale();
  const rows = v.src.categories;
  const columns: ListColumn<PrivacyCategory>[] = [
    { key: "n", label: t("swSetup.regColKind"), render: (c) => (
      <>{c.name}{c.sensitive && (
        <small className={s.small}>
          <Status tone="warn">{t("swSetup.regSensitive")}</Status></small>)}
        <small className={s.small}>{c.holds}</small>
        <small className={s.small}>{t("swSetup.regWhy",
          { why: c.why })}</small>
        <small className={s.small}>{c.basis}</small>
        <small className={s.small}>{t("swSetup.regSeenBy",
          { names: c.seenBy.join(", ") })}
        </small></>) },
    { key: "k", label: t("swSetup.shKept"), end: true, render: (c) => (
      <>{monthsText(v.months[c.id]!, t)}
        <small className={s.small}>{t("swSetup.regSample")}
        </small></>) },
  ];
  if (v.removalOn) {
    columns.push({ key: "r", label: say("r.ifAsked"), end: true,
      render: (c) => say(`h.${handlingOf(c.id)}`) });
  }
  return (
    <FilterList title={t("swSetup.regTitle")}
      lede={t("swSetup.regLede", { notice: v.src.notice })}
      rows={rows} rowKey={(c) => c.id}
      searchText={(c) => `${c.name} ${c.holds} ${c.why}`}
      columns={columns}
      empty={t("swSetup.regEmpty")} />
  );
}
