import { seatOf } from "../nav/seats";
import { isHr } from "../people/expiry/model";
import { useDemo } from "../demo/state";
import { dayText } from "../people/words";
import { FilterList, StatusPill } from "../ui/templates";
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
  const rows = caseViews(data, state);
  const hr = isHr(seatOf(state));
  return (
    <FilterList title="PRO cases"
      lede={hr ? "Papers shared with the PRO, and what each is waiting " +
        "for. Share a paper from Documents expiring."
        : "Papers HR shared with the PRO. HR is handling them."}
      rows={rows} rowKey={(r) => r.case.id} summary={[]}
      searchText={(r) => `${r.case.ref} ${r.case.pro.name} ` +
        `${r.row?.holderName ?? ""}`}
      searchPlaceholder="Search a case, a name or the PRO"
      segments={[
        { id: "all", label: "All", match: () => true },
        { id: "wait", label: "Waiting on HR", match: waitsOnHr },
        { id: "open", label: "Open", match: (r: CaseView) => !r.closed },
        { id: "closed", label: "Closed", match: (r: CaseView) => r.closed },
      ]}
      rowHref={(r) => caseHref(r.case.id)}
      columns={[
        { key: "who", label: "Case", render: (r) => (
          <span>{r.row?.holderName ?? "Paper"}<span className={s.meta}>
            {" "}· {r.case.requestType} · {r.case.ref}</span></span>) },
        { key: "pro", label: "PRO", render: (r) => r.case.pro.name },
        { key: "by", label: "Needed by", render: (r) =>
          dayText(r.case.deadline, "en") },
        { key: "st", label: "Status", render: (r) => (
          <StatusPill tone={waitsOnHr(r) ? "warn" : r.closed ? "done"
            : "neutral"}>{waitsOnHr(r) ? "Waiting on HR"
              : data.pro.stepWord[r.status]}</StatusPill>) },
      ]}
      empty={"Nothing is with the PRO. Open Documents expiring and " +
        "choose Share with PRO."} />
  );
}
