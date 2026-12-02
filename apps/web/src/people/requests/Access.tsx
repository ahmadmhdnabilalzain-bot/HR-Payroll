import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import type { T } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { DeclineControl } from "../../ui/decline/DeclineControl";
import { DeclineReason } from "../../ui/decline/DeclineReason";
import {
  FilterList,
  KeyValues,
  RecordTabs,
} from "../../ui/templates";
import { History, type HistoryItem } from "../papers/History";
import { NotFound } from "../papers/Outside";
import { Stack, Status } from "../papers/Status";
import { ChainDecision, chainHistory, chainLine, signChain, signsNext }
  from "./chain";
import { RowDeclineDecision } from "./DeclineRow";
import {
  accessIsOpen,
  accessRows,
  declineWhy,
  type AccessRow,
} from "./model";
import s from "./requests.module.css";
import { useRequests, type Requests } from "./useRequests";
import { ACCESS_STATUS, VERB, waitText } from "./words";

const LIST = hrefOf("people", "requests", "access");

/** E15, the queue side: who asked for which role. */
export function AccessQueue() {
  const p = useRequests();
  const { t } = useLocale();
  const rows = accessRows(p.data, p.state);
  return (
    <FilterList title={t("swRequests.accTitle")}
      lede={t("swRequests.accLede")}
      rows={rows} rowKey={(r) => r.id}
      searchText={(r) => `${r.roleLabel} ${p.nameOf(r.employeeId)}`}
      rowHref={(r) => hrefOf("people", "requests", "access", r.id)}
      avatar={(r) => ({ id: r.employeeId, name: p.nameOf(r.employeeId) })}
      rowActions={(r) => r.chain !== null ? <ChainDecision p={p} r={r} /> : (
        <RowDeclineDecision open={accessIsOpen(r)} mine
          yes={{ label: t("swRequests.accGiveRole"),
            run: () => p.record(r.id, "granted",
              t("swRequests.accGivenMsg", { role: r.roleLabel,
                name: p.nameOf(r.employeeId) }), r.step) }}
          declineLabel={t("swRequests.btnDecline")}
          onDecline={(why) => p.record(r.id, "declined",
            t("swRequests.accDeclinedMsg"), r.step, why)}
          undo={r.step === null ? undefined
            : () => p.dispatch({ type: "req-undo", id: r.id })} />
      )}
      segments={[
        { id: "todo", label: t("swRequests.segToDo"),
          match: accessIsOpen },
        { id: "done", label: t("swRequests.segClosed"),
          match: (r) => !accessIsOpen(r) },
        { id: "all", label: t("swRequests.segAll"), match: () => true },
      ]}
      columns={[
        { key: "t", label: t("swRequests.colPerson"), render: (r) => (
          <Stack main={p.nameOf(r.employeeId)}
            sub={p.roleOf(r.employeeId)} />) },
        { key: "o", label: t("swRequests.accColRole"),
          render: (r) => r.roleLabel },
        { key: "r", label: t("swRequests.colRaised"),
          render: (r) => p.when(r.raisedOn) },
        { key: "w", label: t("swRequests.colWaiting"), render: (r) =>
          r.waiting === null ? "" : waitText(r.waiting, t) },
        { key: "s", label: t("swRequests.colStatus"), render: (r) => {
          const [key, tone] = ACCESS_STATUS[r.status];
          const word = t(key);
          return r.chain === null ? <Status word={word} tone={tone} />
            : <Stack main={<Status word={word} tone={tone} />}
              sub={chainLine(p, r.chain)} />;
        } },
      ]}
      empty={t("swRequests.accEmpty")} />
  );
}

function historyOf(p: Requests, r: AccessRow, t: T): HistoryItem[] {
  if (r.chain !== null) return chainHistory(p, r, r.chain);
  const raised: HistoryItem = { text: t("swRequests.accHistAskedBy",
    { name: p.nameOf(r.employeeId) }), when: p.when(r.raisedOn), tone: "info" };
  if (r.step === null) {
    return r.status === "granted" ? [raised, {
      text: t("swRequests.accHistGiven"), tone: "ok" }] : [raised];
  }
  const [key, tone] = ACCESS_STATUS[r.status];
  return [raised, { text: p.byLine(t(VERB[r.status] ?? key), r.step),
    tone }];
}

export function AccessRecord(props: { id: string }) {
  const p = useRequests();
  const { t } = useLocale();
  const r = accessRows(p.data, p.state).find((x) => x.id === props.id);
  if (r === undefined) {
    return <NotFound what="access request"
      back={t("swRequests.accTitle")} href={LIST} />;
  }
  const [key] = ACCESS_STATUS[r.status];
  const word = t(key);
  const set = (status: string, msg: string): void =>
    p.record(r.id, status, msg, r.step);
  const actions = r.chain !== null ? (signsNext(p, r.chain) ? (
    <>
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => signChain(p, r, true)}>
        {t("swRequests.btnSign")}</button>
      <DeclineControl label={t("swRequests.btnDecline")}
        title={t("swRequests.btnDecline")}
        submitLabel={t("swRequests.btnDecline")}
        className={`${b.btn} ${b.quiet}`}
        onDecline={(why) => signChain(p, r, false, why)} />
    </>
  ) : undefined) : accessIsOpen(r) ? (
    <>
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => set("granted", t("swRequests.accGivenMsg",
          { role: r.roleLabel, name: p.nameOf(r.employeeId) }))}>
        {t("swRequests.accGiveTheRole")}</button>
      <DeclineControl label={t("swRequests.btnDecline")}
        title={t("swRequests.btnDecline")}
        submitLabel={t("swRequests.btnDecline")}
        className={`${b.btn} ${b.quiet}`}
        onDecline={(why) => p.record(r.id, "declined",
          t("swRequests.accDeclinedMsg"), r.step, why)} />
    </>
  ) : r.step !== null ? (
    <button type="button" className={`${b.btn} ${b.secondary}`}
      onClick={() => p.dispatch({ type: "req-undo", id: r.id })}>
      {t("swRequests.btnReopen")}</button>
  ) : undefined;
  return (
    <RecordTabs person={r.employeeId}
      title={r.roleLabel} lede={`${p.nameOf(r.employeeId)}, ` +
      p.roleOf(r.employeeId)} back={{ label: t("swRequests.accTitle"),
      href: LIST }}
    stats={[{ label: t("swRequests.colStatus"), value: word },
      { label: t("swRequests.colRaised"), value: p.when(r.raisedOn) },
      { label: t("swRequests.colOpenFor"), value: r.waiting === null
        ? t("swRequests.statClosed") : waitText(r.waiting, t) }]}
    actions={actions}
    tabs={[
      { id: "request", label: t("swRequests.colRequest"), render: () => (
        <div className={s.block}>
          <KeyValues items={[
            { label: t("swRequests.colPerson"),
              value: p.nameOf(r.employeeId) },
            { label: t("swRequests.accColRole"), value: r.roleLabel },
            { label: t("swRequests.colWhy"), value: r.reason },
            ...(r.chain === null ? [] : [{
              label: t("swRequests.accKvSigning"),
              value: chainLine(p, r.chain) }]),
          ]} />
          <DeclineReason reason={declineWhy(r.chain === null ? r.step
            : r.chain.steps.at(-1) ?? null)} />
          <a className={s.link} href={hrefOf("setup", "access", "who")}>
            {t("swRequests.accWhatAllows")}</a>
        </div>) },
      { id: "history", label: t("swRequests.tabHistory"),
        render: () => <History items={historyOf(p, r, t)} /> },
    ]} />
  );
}
