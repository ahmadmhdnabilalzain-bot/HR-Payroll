import { seatOf } from "../nav/seats";
import { isHr } from "../people/expiry/model";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { dayText } from "../people/words";
import { FilterList, StatusPill } from "../ui/templates";
import { Card } from "../ui/kit";
import { caseHref, caseViews, type CaseView } from "./model";
import s from "./pro.module.css";

/** True when the case waits on HR: a quotation or a request. */
const waitsOnHr = (c: CaseView): boolean => !c.closed && (
  c.quotes.some((q) => q.decision === null) ||
  c.requests.some((r) => r.answer === null));

/**
 * PRO cases (`#/people/papers/pro`): every paper HR shared with the PRO.
 * HR works them; the General manager reads the same list.
 */
export function CaseList() {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const rows = caseViews(data, state);
  const hr = isHr(seatOf(state));
  return (
    <Card pad="sm">
      <FilterList title={t("swProMeDocs.proListTitle")}
        lede={hr ? t("swProMeDocs.proListLedeHr")
          : t("swProMeDocs.proListLedeOther")}
        rows={rows} rowKey={(r) => r.case.id} summary={[]}
        searchText={(r) => `${r.case.ref} ${r.case.pro.name} ` +
          `${r.row?.holderName ?? ""}`}
        searchPlaceholder={t("swProMeDocs.proListSearch")}
        segments={[
          { id: "all", label: t("swProMeDocs.proListAll"), match: () => true },
          { id: "wait", label: t("swProMeDocs.proListWaiting"),
            match: waitsOnHr },
          { id: "open", label: t("swProMeDocs.proListOpen"),
            match: (r: CaseView) => !r.closed },
          { id: "closed", label: t("swProMeDocs.proListClosed"),
            match: (r: CaseView) => r.closed },
        ]}
        rowHref={(r) => caseHref(r.case.id)}
        columns={[
          { key: "who", label: t("swProMeDocs.proListColCase"),
            render: (r) => (
            <span>{r.row?.holderName ?? t("swProMeDocs.proListPaper")}<span
              className={s.meta}>
              {" "}· {r.case.requestType} · {r.case.ref}</span></span>) },
          { key: "pro", label: "PRO", render: (r) => r.case.pro.name },
          { key: "by", label: t("swProMeDocs.proListNeededBy"), render: (r) =>
            dayText(r.case.deadline, "en") },
          { key: "st", label: t("swProMeDocs.proListStatus"), render: (r) => (
            <StatusPill tone={waitsOnHr(r) ? "warn" : r.closed ? "done"
              : "neutral"}>{waitsOnHr(r) ? t("swProMeDocs.proListWaiting")
                : data.pro.stepWord[r.status]}</StatusPill>) },
        ]}
        empty={t("swProMeDocs.proListEmpty")} />
    </Card>
  );
}
