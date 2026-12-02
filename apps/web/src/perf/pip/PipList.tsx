import { type FormEvent, useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Button } from "../../ui/Button";
import { Avatar, Card, StatusChip, type KitTone } from "../../ui/kit";
import { LinkItem } from "../../ui/RowLink";
import { Empty, PageHead, Sheet } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { isIsoDay } from "./schedule";
import { mayOpen, seesPlan } from "./rules";
import { pipStatus, type PipPlan, type PipStatus } from "./state";
import s from "./pip.module.css";
import { lineManagerOf, useWho } from "./view";
import { pick, STATUS, SUPPORT, W } from "./words";

/** The chip tone of each plan status: a word and a shape, never colour
 * alone. Shared with the plan's page and the employee's panel. */
export const STATUS_TONE: Record<PipStatus, KitTone> = {
  open: "info",
  "awaiting-signoff": "attention",
  signed: "positive",
};

/** `#/perf-pip`: the plans the seat may see, and HR's or a manager's
 * way to open one. */
export function PipList() {
  const { state } = useDemo();
  const { lang } = useLocale();
  const who = useWho();
  const [opening, setOpening] = useState(false);
  const rows = state.perfPlans.filter((p) => seesPlan(p, who)).reverse();
  const may = !state.readOnly && (who.role === "hr" ||
    who.role === "manager");
  return (
    <div className={t.page}>
      <PageHead title={pick(W.title, lang)} lede={pick(W.lede, lang)}
        actions={may ? <Button variant="primary"
          onClick={() => setOpening(true)}>{pick(W.open, lang)}</Button>
          : undefined} />
      {rows.length === 0 ? (
        <Empty compact title={pick(W.none, lang)}
          why={pick(W.noneWhy, lang)} />
      ) : (
        <Card pad="none" container>
          <ul className={s.list} aria-label={pick(W.title, lang)}>
            {rows.map((p) => <PlanRow key={p.id} plan={p} />)}
          </ul>
        </Card>
      )}
      <Sheet open={opening} title={pick(W.open, lang)}
        onClose={() => setOpening(false)}>
        <OpenForm onDone={() => setOpening(false)} />
      </Sheet>
    </div>
  );
}

function PlanRow(p: { plan: PipPlan }) {
  const { data } = useDemo();
  const { lang } = useLocale();
  const { plan } = p;
  const emp = data.employee(plan.employeeId).name[lang];
  const status = pipStatus(plan);
  return (
    <LinkItem className={`${s.item} ${s.listRow}`}
      href={hrefOf("perf-pip", String(plan.id))}>
      <Avatar id={plan.employeeId} name={emp} size={32} />
      <span className={s.body}>
        <strong>{emp}</strong>
        <span className={s.muted}>{pick(W.started, lang)}:{" "}
          {formatDate(plan.startOn, lang)}</span>
      </span>
      <StatusChip tone={STATUS_TONE[status]}>
        {pick(STATUS[status], lang)}</StatusChip>
    </LinkItem>
  );
}

/** The side sheet to open a plan. HR picks anyone without a live plan;
 * a line manager picks from their own reports. */
function OpenForm(p: { onDone(): void }) {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const who = useWho();
  const asOf = data.people.asOf;
  const choices = data.employees().filter((e) => mayOpen(e.id,
    lineManagerOf(data, e.id), who) && !state.perfPlans.some((x) =>
    x.employeeId === e.id && pipStatus(x) !== "signed"));
  const [employeeId, setEmployeeId] = useState("");
  const [reason, setReason] = useState("");
  const [startOn, setStartOn] = useState(asOf);
  const [support, setSupport] = useState<string[]>([]);
  const [missing, setMissing] = useState(false);
  const toggle = (k: string): void => setSupport((xs) => xs.includes(k)
    ? xs.filter((x) => x !== k) : [...xs, k]);
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (employeeId === "" || reason.trim() === "" || !isIsoDay(startOn)) {
      setMissing(true);
      return;
    }
    dispatch({ type: "pip-open", employeeId,
      managerId: lineManagerOf(data, employeeId), reason, startOn, support,
      by: who.by, role: who.role, at: asOf });
    p.onDone();
  };
  if (choices.length === 0) {
    return <p className={s.muted}>{pick(W.noneToOpen, lang)}</p>;
  }
  return (
    <form className={s.form} onSubmit={submit} noValidate>
      <label className={s.field}>{pick(W.employee, lang)}
        <select value={employeeId} onChange={(e) =>
          setEmployeeId(e.target.value)}>
          <option value="">-</option>
          {choices.map((e) => <option key={e.id} value={e.id}>
            {e.name[lang]}</option>)}
        </select>
      </label>
      <label className={s.field}>{pick(W.reason, lang)}
        <textarea rows={4} value={reason} onChange={(e) =>
          setReason(e.target.value)} />
      </label>
      <label className={s.field}>{pick(W.start, lang)}
        <input type="date" value={startOn} onChange={(e) =>
          setStartOn(e.target.value)} />
      </label>
      <fieldset className={s.field}>
        <legend>{pick(W.support, lang)}</legend>
        <div className={s.checks}>
          {Object.keys(SUPPORT).map((k) => (
            <label key={k} className={s.check}>
              <input type="checkbox" checked={support.includes(k)}
                onChange={() => toggle(k)} />
              {pick(SUPPORT[k] ?? { en: k, ar: k }, lang)}
            </label>
          ))}
        </div>
      </fieldset>
      {missing && <p className={s.muted}>{pick(W.needFields, lang)}</p>}
      <div className={s.acts}>
        <Button type="submit" variant="primary">
          {pick(W.submitOpen, lang)}</Button>
        <Button variant="quiet" onClick={p.onDone}>
          {pick(W.cancel, lang)}</Button>
      </div>
    </form>
  );
}
