import { detailAudit } from "../../demo/people-overlay";
import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import type { T } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { DeclineControl } from "../../ui/decline/DeclineControl";
import { DeclineReason } from "../../ui/decline/DeclineReason";
import { FilterList, KeyValues, RecordTabs } from "../../ui/templates";
import { History, type HistoryItem } from "../papers/History";
import { NotFound } from "../papers/Outside";
import { Stack, Status } from "../papers/Status";
import {
  changeIsOpen,
  changeRows,
  declineWhy,
  type ChangeRow,
} from "./model";
import s from "./requests.module.css";
import { useRequests, type Requests } from "./useRequests";
import { CHANGE_STATUS, VERB, waitText } from "./words";

const LIST = hrefOf("people", "requests", "changes");

/** P32: changes of personal details that staff asked for. */
export function Changes() {
  const p = useRequests();
  const { t } = useLocale();
  const rows = changeRows(p.data, p.state);
  return (
    <FilterList title={t("swRequests.chgTitle")}
      lede={t("swRequests.chgLede")}
      rows={rows} rowKey={(r) => r.id}
      searchText={(r) => `${r.field} ${p.nameOf(r.employeeId)}`}
      avatar={(r) => ({ id: r.employeeId, name: p.nameOf(r.employeeId) })}
      rowHref={(r) => hrefOf("people", "requests", "changes", r.id)}
      segments={[
        { id: "todo", label: t("swRequests.segToDo"),
          match: changeIsOpen },
        { id: "done", label: t("swRequests.segClosed"),
          match: (r) => !changeIsOpen(r) },
        { id: "all", label: t("swRequests.segAll"), match: () => true },
      ]}
      columns={[
        { key: "t", label: t("swRequests.chgColChange"), render: (r) => (
          <Stack main={r.field} sub={p.nameOf(r.employeeId)} />) },
        { key: "n", label: t("swRequests.chgColNew"),
          render: (r) => r.proposed },
        { key: "r", label: t("swRequests.colRaised"),
          render: (r) => p.when(r.raisedOn) },
        { key: "w", label: t("swRequests.colWaiting"), render: (r) =>
          r.waiting === null ? "" : waitText(r.waiting, t) },
        { key: "s", label: t("swRequests.colStatus"), render: (r) => {
          const [key, tone] = CHANGE_STATUS[r.status];
          return <Status word={t(key)} tone={tone} />;
        } },
      ]}
      empty={t("swRequests.chgEmpty")} />
  );
}

function historyOf(p: Requests, r: ChangeRow, t: T): HistoryItem[] {
  const raised: HistoryItem = { text: t("swRequests.accHistAskedBy",
    { name: p.nameOf(r.employeeId) }), when: p.when(r.raisedOn), tone: "info" };
  if (r.step === null) return [raised];
  const [key, tone] = CHANGE_STATUS[r.status];
  return [raised, { text: p.byLine(t(VERB[r.status] ?? key), r.step),
    tone }];
}

/** One change request, with the decision. */
export function ChangeRecord(props: { id: string }) {
  const p = useRequests();
  const { t } = useLocale();
  const r = changeRows(p.data, p.state).find((x) => x.id === props.id);
  if (r === undefined) {
    return <NotFound what="change request"
      back={t("swRequests.chgBack")} href={LIST} />;
  }
  const [key] = CHANGE_STATUS[r.status];
  const word = t(key);
  const set = (status: string, msg: string): void => {
    p.record(r.id, status, msg, r.step);
    if (status !== "done") return;
    p.dispatch({ type: "audit-append", entry: detailAudit(p.data,
      { id: p.me, name: p.data.employee(p.me).name.en }, r.employeeId,
      r.field, r.id) });
  };
  const needsProof = r.proof !== "None needed" && r.status === "open";
  const actions = changeIsOpen(r) ? (
    <>
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => set("done", t("swRequests.chgUpdatedMsg",
          { name: p.nameOf(r.employeeId) }))}>
        {t("swRequests.chgUpdate")}</button>
      {needsProof && (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => set("proof", t("swRequests.chgProofMsg"))}>
          {t("swRequests.chgAskProof")}</button>
      )}
      <DeclineControl label={t("swRequests.btnDecline")}
        title={t("swRequests.btnDecline")}
        submitLabel={t("swRequests.btnDecline")}
        className={`${b.btn} ${b.quiet}`}
        onDecline={(why) => p.record(r.id, "declined",
          t("swRequests.chgDeclinedMsg"), r.step, why)} />
    </>
  ) : r.step !== null ? (
    <button type="button" className={`${b.btn} ${b.secondary}`}
      onClick={() => p.dispatch({ type: "req-undo", id: r.id })}>
      {t("swRequests.btnReopen")}</button>
  ) : undefined;
  return (
    <RecordTabs person={r.employeeId}
      title={r.field} lede={`${p.nameOf(r.employeeId)}, ` +
      p.roleOf(r.employeeId)} back={{ label: t("swRequests.chgBack"),
      href: LIST }}
    stats={[{ label: t("swRequests.colStatus"), value: word },
      { label: t("swRequests.colRaised"), value: p.when(r.raisedOn) },
      { label: t("swRequests.colOpenFor"), value: r.waiting === null
        ? t("swRequests.statClosed") : waitText(r.waiting, t) }]}
    actions={actions}
    tabs={[
      { id: "change", label: t("swRequests.chgColChange"),
        render: () => (
        <div className={s.block}>
          <Card as="section" labelledBy="chg-title" pad="md">
            <SectionHeader id="chg-title" level={3}
              title={t("swRequests.chgColChange")} />
            <KeyValues items={[
              { label: t("swRequests.colPerson"),
                value: <a className={s.link}
                  href={hrefOf("people", r.employeeId)}>
                  {p.nameOf(r.employeeId)}</a> },
              { label: t("swRequests.chgKvOnFile"), value: r.current },
              { label: t("swRequests.chgColNew"), value: r.proposed },
              { label: t("swRequests.chgKvProof"), value: r.proof },
              { label: t("swRequests.colAssignedTo"),
                value: p.nameOf(r.assignedTo) },
              ...(r.note === "" ? [] : [{
                label: t("swRequests.colNote"),
                value: r.note }]),
            ]} />
            <DeclineReason reason={declineWhy(r.step)} />
          </Card>
        </div>) },
      { id: "history", label: t("swRequests.tabHistory"),
        render: () => <History items={historyOf(p, r, t)} /> },
    ]} />
  );
}
