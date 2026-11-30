import type { RequestStatus } from "../../demo/data/hiring-types";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { FilterList } from "../../ui/templates";
import { Dot } from "../moves/Dot";
import type { Tone } from "../moves/view";
import {
  actsFor,
  financeHolds,
  mayRaise,
  requestHref,
  timelineOf,
  visibleRequests,
  type RequestNow,
} from "./model";

export const REQUEST_TONE: Record<RequestStatus, Tone> = {
  "with-hr": "info", changes: "warn", "with-gm": "info", open: "ok",
  "on-hold": "warn", declined: "neutral", withdrawn: "neutral",
  filled: "neutral" };

const REVIEW: readonly RequestStatus[] = ["with-hr", "changes", "with-gm"];
const OPEN: readonly RequestStatus[] = ["open", "on-hold"];

/** P10: every hiring request the role may see, newest first. */
export function RequestList() {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const me = personFor(data, state.role);
  const rows = [...visibleRequests(data, state)].reverse();
  const mine = (r: RequestNow): boolean =>
    actsFor(r, state.role, me, financeHolds(r, state.hirePol))
      .some((a) => a.primary);
  /** "In 21 days" to the offer target, or late, for open positions. */
  const plan = (r: RequestNow): string => {
    if (r.status !== "open") return "";
    const late = timelineOf(data, state, r).find((m) =>
      m.state === "overdue");
    if (late !== undefined) {
      return t("swHiring.rlBehind", { label: late.label });
    }
    const n = data.hiring.daysLeft(r.signedOffIso, r.timeToFillDays);
    return n === null ? "" : n < 0 ? t("swHiring.gPast", { n: -n })
      : t("swHiring.rlToFill", { n });
  };
  const manager = state.role === "manager";
  return (
    <FilterList title={manager ? t("swHiring.rlTitleMine")
      : t("swHiring.gReqsTitle")} rows={rows}
      lede={t("swHiring.rlLede")}
      rowKey={(r) => r.id}
      rowHref={(r) => requestHref(r.id)}
      searchText={(r) => `${r.title} ${r.number} ${r.departmentText} ` +
        r.raisedByName}
      segments={[
        ...(manager ? [{ id: "all", label: t("swHiring.gAll"),
          match: () => true }] : []),
        { id: "me", label: t("swHiring.rlWaiting"), match: mine },
        { id: "review", label: t("swHiring.rlReview"), match: (r) =>
          REVIEW.includes(r.status) },
        { id: "open", label: t("swHiring.rlOpen"), match: (r) =>
          OPEN.includes(r.status) },
        { id: "closed", label: t("swHiring.rlClosed"), match: (r) =>
          !REVIEW.includes(r.status) && !OPEN.includes(r.status) },
        ...(manager ? [] : [{ id: "all", label: t("swHiring.gAll"),
          match: () => true }])]}
      columns={[
        { key: "t", label: t("swHiring.gRole"), render: (r) => r.title },
        { key: "n", label: t("swHiring.rlColRequest"),
          render: (r) => r.number },
        { key: "d", label: t("swHiring.gDepartment"),
          render: (r) => r.departmentText },
        { key: "b", label: t("swHiring.rlColRaisedBy"),
          render: (r) => r.raisedByName },
        { key: "s", label: t("swHiring.gStatus"), render: (r) => (
          <Dot tone={REQUEST_TONE[r.status]}>
            {data.hiring.statusText[r.status]}</Dot>
        ) },
        { key: "p", label: t("swHiring.rlColPlan"), render: plan },
        { key: "w", label: t("swHiring.gStart"), end: true, render: (r) =>
          r.start.display }]}
      actions={mayRaise(state.role) ? (
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("people", "hiring", "requests", "new")}>
          {t("swHiring.gRequestHire")}</a>
      ) : undefined}
      empty={t("swHiring.rlEmpty")} />
  );
}
