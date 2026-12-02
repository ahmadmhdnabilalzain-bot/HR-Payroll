import { useState } from "react";
import { addDays, daysBetween } from "@payroll/engine";
import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { canSeePay, personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Checklist } from "../people/moves/Checklist";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { Card, SectionHeader } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { ApprovalForm, KeyValues } from "../ui/templates";
import { fillW, useLife } from "./life-words";
import { leaverItems, listIdOf, settlementExplain, settlementOf }
  from "./leaver";
import { settleWhen, type Row } from "./model";
import s from "./resign.module.css";

/** The leaver checklist of a resignation that is on record. */
export function LeaverTab(p: { row: Row }) {
  const { lang } = useLocale();
  const W = useLife();
  const r = p.row;
  const items = leaverItems(r, W, (iso) => formatDate(iso, lang));
  return <Checklist listId={listIdOf(r)} items={items} subject={r.name} />;
}

/**
 * The engine's own working for a resignation still waiting, labelled
 * as an estimate. It is the same calculation the settlement uses; the
 * figure is final only once the resignation is accepted.
 */
export function EstimateTab(p: { row: Row }) {
  const { lang, t } = useLocale();
  const W = useLife();
  const { data, state } = useDemo();
  const r = p.row;
  if (!canSeePay(data, state, r.employeeId)) {
    return <p className={s.muted}>{W.settleNoPay}</p>;
  }
  const x = settlementOf(data, state, r);
  if (x === null) return <p className={s.muted}>{W.settleNone}</p>;
  return (
    <div className={s.block} data-testid="resign-estimate">
      <h2 className={s.h2}>{t("resign.estimateLabel")}</h2>
      <p className={s.row}>
        <span>{W.settleTotal}</span>
        <Money value={x.settle.total} size="lg" />
      </p>
      <p className={s.muted}>{settleWhen(r, t)}</p>
    </div>
  );
}

/** The settlement figure, with its working one press away. */
export function SettleTab(p: { row: Row }) {
  const { lang } = useLocale();
  const W = useLife();
  const { data, state } = useDemo();
  const r = p.row;
  if (!canSeePay(data, state, r.employeeId)) {
    return <p className={s.muted}>{W.settleNoPay}</p>;
  }
  const x = settlementOf(data, state, r);
  if (x === null) return <p className={s.muted}>{W.settleNone}</p>;
  const day = (iso: string): string => formatDate(iso, lang);
  const person = data.people.person(r.employeeId);
  const e = settlementExplain(r, x, W, person?.name[lang] ?? r.name, day,
    person?.joinedOn ?? r.sentOn);
  return (
    <div data-testid="resign-settlement">
      <Card container pad="md" className={s.block}>
        <SectionHeader level={2} title={W.settleTitle} />
        <KeyValues items={[
          { label: W.settleGratuity, value: <Money value={x.settle.gratuity}
            /> },
          { label: W.settleLeave, value: <Money value={x.settle.leavePay}
            /> }]} />
        <p className={s.total}>
          <span>{W.settleTotal}</span>
          <Explainable explanation={e}>
            <Money value={x.settle.total} size="lg" />
          </Explainable>
        </p>
        <p className={s.muted}>{fillW(W.settleDays,
          { days: x.settle.unusedDays })}</p>
        <p className={s.muted}>{fillW(W.settleGrade,
          { reason: x.settle.reason })}</p>
        <p className={s.muted}>{W.settleNote}</p>
      </Card>
    </div>
  );
}

/** Where a person finds the settlement figure. */
export const settlementHref = (r: Pick<Row, "id">): string =>
  hrefOf("resign", r.id, "settlement");

/** The agreed notice: shown to all, recorded by HR or the GM. */
export function NoticeTab(p: { row: Row }) {
  const { lang } = useLocale();
  const W = useLife();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [kind, setKind] = useState<"shorter" | "start" | null>(null);
  const r = p.row;
  const me = personFor(data, state.role);
  const nm = (id: string): string => data.people.person(id)?.name[lang]
    ?? id;
  const day = (iso: string): string => formatDate(iso, lang);
  const live = r.progress.phase === "waiting" ||
    r.progress.phase === "accepted";
  const may = !state.readOnly && live && r.lastDay > data.people.asOf &&
    (state.role === "hr" || state.role === "gm");
  const c = r.change;
  const kindWord = (k: "shorter" | "start"): string => k === "shorter"
    ? W.kindShorter : W.kindStart;
  const people = [...new Set([...r.chain.map((x) => x.personId),
    data.people.personas().hrId, data.people.personas().gmId])]
    .filter((id) => id !== r.employeeId);
  const fields = (k: "shorter" | "start") => [
    { key: "date", label: k === "shorter" ? W.changeLast : W.changeFrom,
      kind: "date" as const, required: true,
      initial: k === "shorter" ? r.lastDay : r.noticeFrom },
    { key: "by", label: W.changeBy, kind: "select" as const,
      required: true, initial: people[0] ?? "", options: people.map(
        (id) => ({ value: id, label: nm(id) })) },
    { key: "note", label: W.changeNote, kind: "text" as const,
      initial: "" }];
  const submit = (k: "shorter" | "start", v: Record<string, string>):
    string | null => {
    const date = v["date"] ?? "";
    const from = k === "start" ? date : r.noticeFrom;
    const last = k === "start" ? addDays(date, r.noticeDays) : date;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return W.changeBadDate;
    if (last < from) return W.changeBadOrder;
    if (k === "shorter" && daysBetween(from, last) >= r.baseDays) {
      return fillW(W.changeBadShorter, { date: day(r.lastDay) });
    }
    dispatch({ type: "resign-change", change: { target: r.id, kind: k,
      noticeFrom: from, lastDay: last, agreedBy: v["by"] ?? "", by: me,
      on: data.people.asOf, note: (v["note"] ?? "").trim() } });
    toast.show(fillW(W.changeToast, { date: day(last) }), () =>
      dispatch({ type: "resign-change-undo", target: r.id }));
    return null;
  };
  return (
    <div data-testid="resign-notice">
      <Card container pad="md" className={s.block}>
        <SectionHeader level={2} title={W.changeTitle} />
        <KeyValues items={[
          { label: W.changeFrom, value: day(r.noticeFrom) },
          { label: W.changeLast, value: day(r.lastDay) }]} />
        {c === null ? <p className={s.muted}>{W.changeNone}</p> : (
          <Card informational variant="flat" pad="sm">
            <p data-testid="resign-change-line">
              {fillW(W.changeSummary, { kind: kindWord(c.kind),
                from: day(c.noticeFrom), to: day(c.lastDay),
                days: r.noticeDays, who: nm(c.agreedBy) })}</p>
          </Card>)}
        {may && (
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setKind("shorter")}>{W.changeShorter}</button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setKind("start")}>{W.changeStart}</button>
            {c !== null && (
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => {
                  dispatch({ type: "resign-change-undo", target: r.id });
                  toast.show(W.changeUndone);
                }}>{W.changeUndo}</button>)}
          </div>)}
        {kind !== null && (
          <ApprovalForm open key={kind}
            title={kind === "shorter" ? W.changeShorter : W.changeStart}
            maker={nm(me)} checker={nm(r.employeeId)}
            route={fillW(W.changeRoute, { maker: nm(me),
              who: nm(people[0] ?? me) })}
            submitLabel={W.changeSubmit} fields={fields(kind)}
            onSubmit={(v) => submit(kind, v)}
            onClose={() => setKind(null)} />)}
      </Card>
    </div>
  );
}
