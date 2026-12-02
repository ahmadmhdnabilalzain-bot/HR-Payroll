import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import type { T } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { FilterList, KeyValues, RecordTabs } from "../../ui/templates";
import { Card } from "../../ui/kit";
import { History, type HistoryItem } from "./History";
import { warningRows, type WarningRow } from "./model";
import { NotFound } from "./Outside";
import s from "./papers.module.css";
import { Stack, Status } from "./Status";
import { usePapers, type Papers } from "./usePapers";
import { VERB, WARNING_STATUS } from "./words";
import { signTab } from "../esign/Sign";

const LIST = hrefOf("people", "papers", "warnings");

/** P47: warnings and disciplinary records (records only). */
export function Warnings() {
  const p = usePapers();
  const { t } = useLocale();
  const rows = warningRows(p.data, p.state);
  return (
    <FilterList title={t("swRequests.warnTitle")}
      lede={t("swRequests.warnLede")}
      rows={rows} rowKey={(w) => w.id}
      searchText={(w) => `${w.level} ${p.nameOf(w.employeeId)}`}
      rowHref={(w) => hrefOf("people", "papers", "warnings", w.id)}
      segments={[
        { id: "draft", label: t("swRequests.warnSegDrafts"),
          match: (w) => w.status === "draft" },
        { id: "all", label: t("swRequests.segAll"), match: () => true },
      ]}
      columns={[
        { key: "l", label: t("swRequests.warnColWarning"), render: (w) => (
          <Stack main={w.level} sub={p.nameOf(w.employeeId)} />) },
        { key: "r", label: t("swRequests.colReason"),
          render: (w) => w.reason },
        { key: "s", label: t("swRequests.colStatus"), render: (w) => {
          const [word, tone] = WARNING_STATUS[w.status];
          return <Status word={word} tone={tone} />;
        } },
      ]}
      empty={t("swRequests.warnEmpty")} />
  );
}

function historyOf(p: Papers, w: WarningRow, t: T): HistoryItem[] {
  const out: HistoryItem[] = [{ text: t("swRequests.warnHistPrepared",
    { name: p.nameOf(w.issuedById) }), tone: "info" }];
  if (w.step !== null) {
    const [word, tone] = WARNING_STATUS[w.status];
    out.push({ text: p.byLine(VERB[w.status] ?? word, w.step), tone });
  } else if (w.status === "closed") {
    out.push({ text: t("swRequests.warnHistGiven"), tone: "quiet" });
  }
  return out;
}

/** One warning: the reason, the evidence, then issue or discard. */
export function WarningRecord(props: { id: string }) {
  const p = usePapers();
  const { t } = useLocale();
  const w = warningRows(p.data, p.state).find((x) => x.id === props.id);
  if (w === undefined) {
    return <NotFound what="warning" back={t("swRequests.warnTitle")}
      href={LIST} />;
  }
  const [word] = WARNING_STATUS[w.status];
  const act = (status: string, msg: string): void =>
    p.record(w.id, status, msg, w.step);
  const actions = w.status === "draft" ? (
    <>
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => act("issued", t("swRequests.warnIssuedMsg"))}>
        {t("swRequests.warnIssue")}</button>
      <button type="button" className={`${b.btn} ${b.quiet}`}
        onClick={() => act("discarded",
          t("swRequests.warnDiscardedMsg"))}>
        {t("swRequests.warnDiscard")}</button>
    </>
  ) : w.step !== null ? (
    <button type="button" className={`${b.btn} ${b.secondary}`}
      onClick={() => p.dispatch({ type: "paper-undo", id: w.id })}>
      {t("swRequests.warnBackDraft")}</button>
  ) : undefined;
  return (
    <RecordTabs title={w.level}
      back={{ label: t("swRequests.warnTitle"), href: LIST }}
      lede={`${p.nameOf(w.employeeId)}, ${p.roleOf(w.employeeId)}`}
      stats={[{ label: t("swRequests.colStatus"), value: word },
        { label: t("swRequests.wordPrepBy"),
          value: p.nameOf(w.issuedById) },
        { label: t("swRequests.warnDaysRecorded"),
          value: String(w.evidence.length) }]}
      actions={actions}
      tabs={[
        { id: "reason", label: t("swRequests.colReason"), render: () => (
          <div className={s.block}>
            <Card pad="md" container>
              <p>{w.reason}</p>
              <KeyValues items={[
                { label: t("swRequests.colPerson"),
                  value: <a className={s.link}
                  href={hrefOf("people", w.employeeId)}>
                  {p.nameOf(w.employeeId)}</a> },
                { label: t("swRequests.warnKvDates"), value: w.evidence
                  .map((e) => p.when(e)).join(", ") },
                { label: t("swRequests.warnKvDeduction"),
                  value: w.deductionNote },
              ]} />
            </Card>
          </div>) },
        { id: "history", label: t("swRequests.tabHistory"),
          render: () => <History items={historyOf(p, w, t)} /> },
        signTab(`warning:${w.id}`),
      ]} />
  );
}
