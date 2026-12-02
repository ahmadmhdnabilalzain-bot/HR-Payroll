import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import type { T } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { DeclineControl } from "../../ui/decline/DeclineControl";
import { DeclineReason } from "../../ui/decline/DeclineReason";
import {
  ApprovalForm,
  FilterList,
  KeyValues,
  RecordTabs,
} from "../../ui/templates";
import { RowDeclineDecision } from "../requests/DeclineRow";
import { NotFound } from "./Outside";
import { History, type HistoryItem } from "./History";
import { queueRows, requestIsOpen, requestRows, type QueueRow,
  type RequestRow }
  from "./model";
import s from "./papers.module.css";
import { Stack, Status } from "./Status";
import { usePapers, type Papers } from "./usePapers";
import { LINK_LABEL, REQUEST_KINDS, REQUEST_STATUS, VERB, waitText }
  from "./words";

const LIST = hrefOf("people", "papers", "requests");

/** P30 and P31: the HR queue of staff requests, and raising one. */
export function Requests() {
  const p = usePapers();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const rows = queueRows(p.data, p.state);
  const people = p.data.people.people().filter((x) => x.status !== "left");
  const hr = p.nameOf(p.me);
  return (
    <>
      <FilterList<QueueRow> title={t("swRequests.rqTitle")}
        lede={t("swRequests.rqLede")}
        rows={rows} rowKey={(r) => r.id}
        searchText={(r) => `${r.title} ${p.nameOf(r.employeeId)}`}
        rowHref={(r) => r.href ?? hrefOf("people", "papers", "requests",
          r.id)}
        avatar={(r) => ({ id: r.employeeId, name: p.nameOf(r.employeeId) })}
        rowActions={(r) => (
          <RowDeclineDecision open={requestIsOpen(r) && r.href === null}
            mine
            yes={r.status === "open" ? { label: t("swRequests.rqStart"),
              run: () => p.record(r.id, "in-progress",
                t("swRequests.rqStartedMsg"), r.step) }
              : { label: t("swRequests.rqMarkDone"),
                run: () => p.record(r.id, "done",
                  t("swRequests.rqDoneMsg"), r.step) }}
            declineLabel={t("swRequests.btnDecline")}
            onDecline={(why) => p.record(r.id, "declined",
              t("swRequests.rqDeclinedMsg"), r.step, why)}
            undo={r.step === null ? undefined
              : () => p.dispatch({ type: "paper-undo", id: r.id })} />
        )}
        segments={[
          { id: "todo", label: t("swRequests.segToDo"),
            match: requestIsOpen },
          { id: "done", label: t("swRequests.segClosed"),
            match: (r) => !requestIsOpen(r) },
          { id: "all", label: t("swRequests.segAll"),
            match: () => true },
        ]}
        columns={[
          { key: "t", label: t("swRequests.colRequest"), render: (r) => (
            <Stack main={r.title} sub={p.nameOf(r.employeeId)} />) },
          { key: "r", label: t("swRequests.colRaised"),
            render: (r) => p.when(r.raisedOn) },
          { key: "w", label: t("swRequests.colWaiting"), render: (r) =>
            r.waiting === null ? "" : waitText(r.waiting) },
          { key: "s", label: t("swRequests.colStatus"), render: (r) => {
            const [word, tone] = REQUEST_STATUS[r.status];
            return <Status word={word} tone={tone} />;
          } },
        ]}
        empty={t("swRequests.rqEmpty")}
        actions={(
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => setOpen(true)}>
            {t("swRequests.rqRaise")}</button>
        )} />
      <ApprovalForm key={p.state.nextPaper} open={open}
        title={t("swRequests.rqRaiseFor")} maker={hr}
        checker={p.nameOf(p.data.papers.queueOwnerId)}
        submitLabel={t("swRequests.btnSendQueue")}
        onClose={() => setOpen(false)}
        fields={[
          { key: "who", label: t("swRequests.colFor"), kind: "select",
            required: true,
            options: people.map((x) => ({ value: x.id,
              label: x.name[p.lang] })), initial: people[0]?.id ?? "" },
          { key: "kind", label: t("swRequests.rqFieldWhat"),
            kind: "select", required: true,
            options: REQUEST_KINDS.map(([value, label]) =>
              ({ value, label })), initial: "other" },
          { key: "note", label: t("swRequests.tabDetails"),
            kind: "textarea", help: t("swRequests.rqFieldHelp") },
        ]}
        onSubmit={(v) => {
          const kind = REQUEST_KINDS.find(([k]) => k === v["kind"]);
          const who = v["who"] ?? "";
          p.dispatch({ type: "request-new", draft: {
            kind: v["kind"] ?? "other",
            title: kind?.[1] ?? t("swRequests.colRequest"),
            employeeId: who, note: v["note"] ?? "",
            raisedOn: p.data.papers.asOf, by: p.me } });
          p.toast.show(t("swRequests.rqSentFor", { name: p.nameOf(who) }));
          return null;
        }} />
    </>
  );
}

/** Who raised a request made in the demo: name and job, never "HR". */
function byOf(p: Papers, id: string, t: T): string {
  const by = p.state.newRequests.find((x) => x.id === id)?.by;
  const e = by === undefined ? null : p.data.people.person(by);
  return e === null ? t("swRequests.wordHr") : `${e.name.en}, ${e.role.en}`;
}

function historyOf(p: Papers, r: RequestRow, t: T): HistoryItem[] {
  const raised: HistoryItem = r.isNew
    ? { text: t("swRequests.rqHistRaisedFor", {
      name: p.nameOf(r.employeeId), by: byOf(p, r.id, t) }),
      when: p.when(r.raisedOn), tone: "info" }
    : { text: t("swRequests.rqHistRaisedBy",
      { name: p.nameOf(r.employeeId) }),
      when: p.when(r.raisedOn), tone: "info" };
  if (r.step === null) {
    return r.status === "done" ? [raised, {
      text: t("swRequests.wordDone"), tone: "ok" }]
      : [raised];
  }
  const [word, tone] = REQUEST_STATUS[r.status];
  return [raised, { text: p.byLine(VERB[r.status] ?? word, r.step), tone }];
}

/** The record of one request, with the decision. */
export function RequestRecord(props: { id: string }) {
  const p = usePapers();
  const { t } = useLocale();
  const r = requestRows(p.data, p.state).find((x) => x.id === props.id);
  if (r === undefined) {
    return <NotFound what="request" back={t("swRequests.rqTitle")}
      href={LIST} />;
  }
  const [word] = REQUEST_STATUS[r.status];
  const prev = r.step;
  const set = (status: string, msg: string): void =>
    p.record(r.id, status, msg, prev);
  const link = r.linksTo === "enter-iban"
    ? hrefOf("pay-run", "fix")
    : r.linksTo?.startsWith("lt-") === true
      ? hrefOf("people", "papers", "letters", r.linksTo) : null;
  const linkLabel = r.linksTo === "enter-iban"
    ? LINK_LABEL["enter-iban"] : t("swRequests.rqOpenLetter");
  const actions = requestIsOpen(r) ? (
    <>
      {r.status === "open" ? (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => set("in-progress",
            t("swRequests.rqStartedMsg"))}>
          {t("swRequests.rqStart")}</button>
      ) : (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => set("done", t("swRequests.rqDoneMsg"))}>
          {t("swRequests.rqMarkDone")}</button>
      )}
      <DeclineControl label={t("swRequests.btnDecline")}
        title={t("swRequests.btnDecline")}
        submitLabel={t("swRequests.btnDecline")}
        className={`${b.btn} ${b.quiet}`}
        onDecline={(why) => p.record(r.id, "declined",
          t("swRequests.rqDeclinedMsg"), prev, why)} />
    </>
  ) : r.step !== null ? (
    <button type="button" className={`${b.btn} ${b.secondary}`}
      onClick={() => p.dispatch({ type: "paper-undo", id: r.id })}>
      {t("swRequests.btnReopen")}</button>
  ) : undefined;
  return (
    <RecordTabs title={r.title} lede={`${p.nameOf(r.employeeId)}, ` +
      p.roleOf(r.employeeId)} back={{ label: t("swRequests.rqTitle"),
      href: LIST }}
    stats={[{ label: t("swRequests.colStatus"), value: word },
      { label: t("swRequests.colRaised"), value: p.when(r.raisedOn) },
      { label: t("swRequests.colOpenFor"), value: r.waiting === null
        ? t("swRequests.statClosed") : waitText(r.waiting) }]}
    actions={actions}
    tabs={[
      { id: "request", label: t("swRequests.colRequest"), render: () => (
        <div className={s.block}>
          <KeyValues items={[
            { label: t("swRequests.colPerson"), value: <a className={s.link}
              href={hrefOf("people", r.employeeId)}>
              {p.nameOf(r.employeeId)}</a> },
            { label: t("swRequests.colAssignedTo"),
              value: p.nameOf(r.assignedToId) },
            ...(r.note === "" ? [] : [{
              label: t("swRequests.tabDetails"),
              value: r.note }]),
          ]} />
          <DeclineReason reason={r.step?.status === "declined"
            ? r.step.reason ?? null : null} />
          {link !== null && (
            <a className={s.link} href={link}>{linkLabel}</a>
          )}
        </div>) },
      { id: "history", label: t("swRequests.tabHistory"),
        render: () => <History items={historyOf(p, r, t)} /> },
    ]} />
  );
}
