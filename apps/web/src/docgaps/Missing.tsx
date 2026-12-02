import { useMemo, useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { Explainable } from "../components/explain/Explain";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Avatar, Card, SectionHeader } from "../ui/kit";
import { Empty, Guide, PageFoot, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { explainCount } from "./explain";
import { countByKind, listed, readGaps } from "./gaps";
import { mayAct } from "./model";
import { nextRemindOn, remindable, NO_FILTER, type Filter, type Gap }
  from "./rules";
import { scopeWord, summaryExplain } from "./shared";
import { kindWord, useSay } from "./words";
import s from "./docgaps.module.css";

/** `#/docgaps` for HR and the General manager. */
export function Missing() {
  const say = useSay();
  const { lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [f, setF] = useState<Filter>(NO_FILTER);
  const [open, setOpen] = useState<string | null>(null);
  const [why, setWhy] = useState("");
  const r = useMemo(() => readGaps(data, state), [data, state]);
  const act = mayAct(state);
  const me = personFor(data, state.role);
  const day = (iso: string): string => formatDate(iso, lang);
  const name = (id: string): string => data.people.person(id)?.name[lang]
    ?? id;
  const rows = listed(r, f);
  const depts = data.people.departments();
  const grades = [...new Set(r.people.map((p) => p.grade))]
    .sort((x, y) => x - y);
  const kindsOf = [...countByKind(rows)];
  const listEx = explainCount(say, "listed", say("listTitle"),
    say("explainSubject"), rows.length, kindsOf.length === 0
      ? [{ text: say("eListed"), n: 0, op: "add" }]
      : kindsOf.map(([k, n]) => ({ text: kindWord(say, k), n,
        op: "add" as const })), [], say("eFromDocs"));
  const remind = (items: Gap[]): void => {
    const ok = remindable(state.dgReminders, items, r.today);
    dispatch({ type: "dg-remind", items, on: r.today, by: me });
    toast.show(ok.length === 0 ? say("toastRemindNone")
      : say("toastRemind", { count: ok.length }));
  };
  const waived = state.dgWaivers;
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="dg-h">
      <PageHead id="dg-h" title={say("title")} lede={say("lede")}
        actions={(
          <a className={`${b.btn} ${b.secondary}`}
            href={hrefOf("docgaps", "rules")}>{say("rulesLink")}</a>)} />
      <Card as="section" container labelledBy="dg-sum">
        <div className={s.block}>
        <SectionHeader id="dg-sum" title={say("summaryTitle")} />
        {r.summary.length === 0 ? (
          <Card variant="tinted" tone="info" informational>
            <p className={s.notice} data-testid="dg-norules">
              {say("noRules")}</p>
          </Card>
        ) : (
          <ul className={s.list} data-testid="dg-summary">
            {r.summary.map((x) => (
              <li key={x.rule.id} className={s.line}>
                <a href={hrefOf("docgaps", "rules")}>{say("ruleLine", {
                  kind: kindWord(say, x.rule.kind),
                  who: scopeWord(say, x.rule.scope) })}</a>
                <span className={s.counts}>
                  {(["inScope", "holding", "waived", "missing"] as const)
                    .map((w) => (
                      <span key={w}>
                        {say(w === "waived" ? "waivedWord" : w ===
                          "missing" ? "missingWord" : w)}{" "}
                        <Explainable explanation={summaryExplain(say, r,
                          x, w, day(x.rule.from))}>
                          <strong data-testid={`dg-${x.rule.id}-${w}`}>
                            {x[w]}</strong></Explainable>
                      </span>))}
                </span>
              </li>))}
          </ul>)}
        </div>
      </Card>
      <Card as="section" container labelledBy="dg-list">
        <div className={s.block}>
        <SectionHeader id="dg-list" title={say("listTitle")} />
        <div className={s.filters}>
          <div className={s.field}>
            <label className={s.label} htmlFor="dg-dept">
              {say("filterDept")}</label>
            <select id="dg-dept" className={s.input}
              value={f.departmentId ?? ""} onChange={(e) => setF({ ...f,
                departmentId: e.target.value === "" ? null
                  : e.target.value })}>
              <option value="">{say("filterAny")}</option>
              {depts.map((x) => <option key={x.id} value={x.id}>
                {x.name[lang]}</option>)}
            </select>
          </div>
          <div className={s.field}>
            <label className={s.label} htmlFor="dg-grade">
              {say("filterGrade")}</label>
            <select id="dg-grade" className={s.input}
              value={f.grade ?? ""} onChange={(e) => setF({ ...f,
                grade: e.target.value === "" ? null
                  : Number(e.target.value) })}>
              <option value="">{say("filterAny")}</option>
              {grades.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
        </div>
        <p className={s.counts} data-testid="dg-listed">
          <Explainable explanation={listEx}><strong>{rows.length}
          </strong></Explainable>
          <span>{say("listCount", { count: rows.length })}</span></p>
        {act && rows.length > 0 && (
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => remind(rows)}>{say("remindAll")}</button>
          </div>)}
        {rows.length === 0 ? (
          <div data-testid="dg-none">
            <Guide title={say("gT")} why={say("gW")}
          steps={[say("g1"), say("g2"), say("g3")]} /></div>
        ) : (
          <ul className={s.list} data-testid="dg-list">
            {rows.map((g) => {
              const key = `${g.employeeId}|${g.kind}`;
              const next = nextRemindOn(state.dgReminders, g.employeeId,
                g.kind, r.today);
              return (
                <li key={key} className={s.item}>
                  <div className={s.line}>
                    <a className={s.who}
                      href={hrefOf("people", g.employeeId)}>
                      <Avatar id={g.employeeId} size={32}
                        name={name(g.employeeId)} />
                      {name(g.employeeId)}</a>
                    <strong>{kindWord(say, g.kind)}</strong>
                    <span className={s.lineEnd}>
                      {say("since", { day: day(g.since) })}
                      {" · "}{say("askedBy",
                        { rules: g.ruleIds.join(", ") })}
                      {next !== null && ` · ${say("nextRemind",
                        { day: day(next) })}`}</span>
                    {act && (
                      <span className={s.row}>
                        <button type="button" disabled={next !== null}
                          className={`${b.btn} ${b.secondary}`}
                          aria-label={`${say("remind")}: ${name(
                            g.employeeId)}, ${kindWord(say, g.kind)}`}
                          onClick={() => remind([g])}>
                          {say("remind")}</button>
                        <button type="button"
                          className={`${b.btn} ${b.quiet}`}
                          aria-label={`${say("waive")}: ${name(
                            g.employeeId)}, ${kindWord(say, g.kind)}`}
                          onClick={() => { setOpen(key); setWhy(""); }}>
                          {say("waive")}</button>
                      </span>)}
                  </div>
                  {act && open === key && (
                    <Card variant="flat" container>
                    <form className={s.form} onSubmit={(e) => {
                      e.preventDefault();
                      if (why.trim() === "") return;
                      dispatch({ type: "dg-waive",
                        employeeId: g.employeeId, kind: g.kind,
                        reason: why, on: r.today, by: me });
                      toast.show(say("toastWaived"));
                      setOpen(null);
                    }}>
                      <div className={s.field}>
                        <label className={s.label} htmlFor="dg-why">
                          {say("waiveReason", { kind: kindWord(say,
                            g.kind), name: name(g.employeeId) })}</label>
                        <textarea id="dg-why" className={s.area}
                          value={why} onChange={(e) =>
                            setWhy(e.target.value)} />
                      </div>
                      <div className={s.row}>
                        <button type="submit" disabled={why.trim() === ""}
                          className={`${b.btn} ${b.primary}`}>
                          {say("waiveSave")}</button>
                        <button type="button"
                          className={`${b.btn} ${b.quiet}`}
                          onClick={() => setOpen(null)}>
                          {say("waiveCancel")}</button>
                      </div>
                    </form>
                    </Card>)}
                </li>);
            })}
          </ul>)}
        </div>
      </Card>
      <Card as="section" container labelledBy="dg-waived">
        <div className={s.block}>
        <SectionHeader id="dg-waived" title={say("waivedTitle")} />
        {waived.length === 0 ? (
          <div data-testid="dg-waived-none">
            <Empty compact title={say("waivedNone")} /></div>
        ) : (
          <ul className={s.list} data-testid="dg-waived">
            {waived.map((w) => (
              <li key={w.id} className={s.line}>
                <span>{name(w.employeeId)}</span>
                <span className={s.lineEnd}>{say("waivedLine",
                  { kind: kindWord(say, w.kind), day: day(w.on) })}
                  {w.takenBackOn !== null && ` · ${say("waivedBack",
                    { day: day(w.takenBackOn) })}`}</span>
                {act && w.takenBackOn === null && (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    aria-label={`${say("takeBack")}: ${name(
                      w.employeeId)}, ${kindWord(say, w.kind)}`}
                    onClick={() => {
                      dispatch({ type: "dg-unwaive", id: w.id,
                        on: r.today, by: me });
                      toast.show(say("toastTaken"));
                    }}>{say("takeBack")}</button>)}
              </li>))}
          </ul>)}
        </div>
      </Card>
      <Card as="section" informational labelledBy="dg-log">
        <div className={s.block}>
        <SectionHeader id="dg-log" title={say("logTitle")} />
        {state.dgReminders.length === 0 ? (
          <div data-testid="dg-log-none">
            <Empty compact title={say("logNone")} /></div>
        ) : (
          <ul className={s.list} data-testid="dg-log">
            {[...state.dgReminders].reverse().map((m) => (
              <li key={m.id} className={s.line}>
                <span>{name(m.employeeId)}</span>
                <span className={s.lineEnd}>{say("logLine",
                  { kind: kindWord(say, m.kind), day: day(m.on) })}</span>
              </li>))}
          </ul>)}
        </div>
      </Card>
      <PageFoot />
    </section>
  );
}
