import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { DeclineControl } from "../../ui/decline/DeclineControl";
import { DeclineReason } from "../../ui/decline/DeclineReason";
import { FilterList, KeyValues, RecordTabs } from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import { Status, usePrivacyView, type PrivacyView } from "./common";
import type { SubjectRequest } from "./source";
import type { RequestOutcome } from "./state";
import {
  chainState,
  pseudonyms,
  stepsOf,
  type ChainState,
} from "./removal";
import { shownPseudonym } from "./removal-view";
import { useSay, type WordKey } from "./removal-words";
import { RemovalTab } from "./RemovalTab";

const REMOVAL_STATUS: Record<ChainState, WordKey> = {
  hr: "q.statusHr", gm: "q.statusGm", declined: "q.statusDeclined",
  signed: "q.statusGm", anonymised: "q.status" };
import s from "./privacy.module.css";

const OUTCOME: Record<RequestOutcome, MessageKey> = {
  answered: "swSetup.reqOutAnswered",
  "legal-duty": "swSetup.reqOutLegal", declined: "swSetup.reqOutDeclined" };
const base = (...r: string[]): string => hrefOf("setup", "privacy",
  "requests", ...r);

/** S26: requests from staff to see, correct or erase their data. */
export function Requests() {
  const v = usePrivacyView();
  const say = useSay();
  const { t } = useLocale();
  const rows = v.src.requests(v.days);
  const log = v.state.removalLog;
  const pseudo = pseudonyms(log);
  /** The removal chain's word, only once the chain has a step. */
  const removal = (id: string): WordKey | null =>
    stepsOf(log, id).length === 0 ? null
      : REMOVAL_STATUS[chainState(log, id)];
  const done = (id: string): boolean => v.state.requestDecisions[id] !==
    undefined || removal(id) === "q.status" ||
    removal(id) === "q.statusDeclined";
  const nameOf = (r: SubjectRequest): string => {
    const p = pseudo.get(r.employeeId);
    return p === undefined ? r.name : shownPseudonym(v.lang, p);
  };
  return (
    <FilterList title={t("swSetup.reqTitle")}
      lede={t("swSetup.reqLede", { days: v.days })}
      rows={rows} rowKey={(r) => r.id}
      searchText={(r) => `${nameOf(r)} ${r.kindLabel} ${r.summary}`}
      rowHref={(r) => base(r.id)}
      segments={[{ id: "open", label: t("swSetup.reqSegOpen"),
        match: (r) => !done(r.id) },
        { id: "done", label: t("swSetup.reqOutAnswered"),
          match: (r) => done(r.id) }]}
      columns={[
        { key: "n", label: t("swSetup.shPerson"),
          render: (r) => nameOf(r) },
        { key: "k", label: t("swSetup.reqColRequest"),
          render: (r) => r.kindLabel },
        { key: "d", label: t("swSetup.shDue"),
          render: (r) => r.dueOn.display },
        { key: "s", label: t("swSetup.shStatus"), end: true,
          render: (r) => {
          const d = v.state.requestDecisions[r.id];
          const w = removal(r.id);
          return d !== undefined ? <Status tone="ok">{t(OUTCOME[d.outcome])}
            </Status> : w !== null ? <Status tone={w === "q.status" ? "ok"
              : "warn"}>{say(w, { pseudonym: nameOf(r) })}</Status>
            : <Status tone={r.overdue ? "danger" : "warn"}>
              {r.dueText}</Status>;
        } },
      ]}
      empty={t("swSetup.reqEmpty")} />
  );
}

function Decide(p: { v: PrivacyView; id: string; who: string }) {
  const { v } = p;
  const { t } = useLocale();
  const toast = useToast();
  const d = v.state.requestDecisions[p.id];
  const record = (outcome: RequestOutcome, reason?: string): void => {
    v.dispatch({ type: "dsr-decide", id: p.id,
      decision: { outcome, ...v.stamp(), ...(reason === undefined ? {}
        : { reason }) } });
    toast.show(t("swSetup.reqToast", { outcome: t(OUTCOME[outcome]),
      who: p.who }), () => v.dispatch({ type: "dsr-undo",
      id: p.id }));
  };
  if (d !== undefined) {
    return (
      <span className={s.stamp}>
        <Status tone="ok">{t("swSetup.reqOutBy", {
          outcome: t(OUTCOME[d.outcome]), stamp: v.stampText(d) })}</Status>
        {v.canEdit && (
          <button type="button" className={`${b.btn} ${b.quiet} ${s.tap}`}
            onClick={() => v.dispatch({ type: "dsr-undo", id: p.id })}>
            {t("swSetup.shUndo")}</button>)}
      </span>
    );
  }
  if (!v.canEdit) return null;
  return (
    <>
      <DeclineControl label={t("swSetup.reqDecline")}
        title={t("swSetup.reqDecline")}
        submitLabel={t("swSetup.reqDecline")}
        className={`${b.btn} ${b.secondary} ${s.tap}`}
        onDecline={(why) => record("declined", why)} />
      <button type="button" className={`${b.btn} ${b.secondary} ${s.tap}`}
        onClick={() => record("legal-duty")}>
        {t("swSetup.reqKeepLegal")}</button>
      <button type="button" className={`${b.btn} ${b.primary} ${s.tap}`}
        onClick={() => record("answered")}>
        {t("swSetup.reqMarkAnswered")}</button>
    </>
  );
}

export function RequestRecord(props: { id: string }) {
  const v = usePrivacyView();
  const say = useSay();
  const { t } = useLocale();
  const r = v.src.requests(v.days).find((x) => x.id === props.id);
  if (r === undefined) {
    return <p className={s.loading}>{t("swSetup.reqMissing")}</p>;
  }
  const d = v.state.requestDecisions[r.id];
  const kind = v.src.kinds[r.kind];
  const p = pseudonyms(v.state.removalLog).get(r.employeeId);
  const name = p === undefined ? r.name : shownPseudonym(v.lang, p);
  // Removal on request (24dc): an erasure request gets its own tab;
  // while the policy is on, the chain there replaces the answer buttons.
  const erasure = r.kind === "erasure";
  const chain = erasure && (v.removalOn || p !== undefined);
  const removalTab = { id: "removal", label: say("q.tab"),
    render: () => <RemovalTab v={v} r={r} /> };
  return (
    <RecordTabs title={t("swSetup.reqRecordTitle", { kind: r.kindLabel,
        name })}
      lede={kind.help}
      back={{ label: t("swSetup.reqTitle"), href: base() }}
      stats={[{ label: t("swSetup.reqLogged"),
        value: r.receivedOn.display },
        { label: t("swSetup.shDue"), value: r.dueOn.display },
        { label: t("swSetup.shStatus"), value: d !== undefined
          ? t(OUTCOME[d.outcome]) : r.dueText }]}
      actions={chain && d === undefined ? undefined
        : <Decide v={v} id={r.id} who={name} />}
      tabs={[...(chain ? [removalTab] : []),
        { id: "request", label: t("swSetup.reqColRequest"),
          render: () => (
        <KeyValues items={[{ label: t("swSetup.shPerson"), value: name },
          { label: t("swSetup.reqColKind"),
            value: t("swSetup.reqKindArticle", { kind: r.kindLabel,
              article: r.article }) },
          { label: t("swSetup.reqWhatAsk"), value: r.summary },
          { label: t("swSetup.reqDaysToAnswer"),
            value: t("swSetup.reqDaysValue", { days: v.days }) }]} />) },
      { id: "log", label: t("swSetup.reqTabLog"), render: () => (
        d === undefined ? <p>{t("swSetup.reqNoDecision")}</p> : (<>
          <KeyValues items={[{ label: t("swSetup.shDecision"),
            value: t(OUTCOME[d.outcome]) },
            { label: t("swSetup.reqBy"),
              value: v.stampText(d) }]} />
          <DeclineReason reason={d.outcome === "declined"
            ? d.reason ?? null : null} />
        </>)) },
      ...(erasure && !chain ? [removalTab] : [])]} />
  );
}
