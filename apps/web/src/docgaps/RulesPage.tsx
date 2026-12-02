import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { PageFoot, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { mayAct } from "./model";
import { HELD_KINDS, isHeldKind, type DocRule, type HeldKind, type Scope }
  from "./rules";
import { scopeWord } from "./shared";
import { kindWord, useSay } from "./words";
import s from "./docgaps.module.css";

type Who = "all" | "grade" | "role";

/** Add or edit one rule: kind, who, and the day it applies from. */
function RuleForm(p: { rule: DocRule | null; today: string;
  grades: number[]; roles: string[];
  onSave: (kind: HeldKind, scope: Scope, from: string) => void }) {
  const say = useSay();
  const r = p.rule;
  const [kind, setKind] = useState<HeldKind>(r?.kind ?? "passport");
  const [who, setWho] = useState<Who>(r?.scope.by ?? "all");
  const [grade, setGrade] = useState(String(r?.scope.by === "grade"
    ? r.scope.grade : p.grades[0] ?? 1));
  const [role, setRole] = useState(r?.scope.by === "role" ? r.scope.role
    : p.roles[0] ?? "");
  const [from, setFrom] = useState(r?.from ?? p.today);
  const id = r?.id ?? "new";
  const scope = (): Scope => who === "all" ? { by: "all" }
    : who === "grade" ? { by: "grade", grade: Number(grade) }
      : { by: "role", role };
  return (
    <form className={s.form} onSubmit={(e) => {
      e.preventDefault();
      p.onSave(kind, scope(), from);
    }}>
      <div className={s.field}>
        <label className={s.label} htmlFor={`dg-k-${id}`}>
          {say("fKind")}</label>
        <select id={`dg-k-${id}`} className={s.input} value={kind}
          onChange={(e) => {
            if (isHeldKind(e.target.value)) setKind(e.target.value);
          }}>
          {HELD_KINDS.map((k) => <option key={k} value={k}>
            {kindWord(say, k)}</option>)}
        </select>
      </div>
      <div className={s.field}>
        <label className={s.label} htmlFor={`dg-w-${id}`}>
          {say("fWho")}</label>
        <select id={`dg-w-${id}`} className={s.input} value={who}
          onChange={(e) => setWho(e.target.value as Who)}>
          <option value="all">{say("whoAll")}</option>
          <option value="grade">{say("whoGrade")}</option>
          <option value="role">{say("whoRole")}</option>
        </select>
      </div>
      {who === "grade" && (
        <div className={s.field}>
          <label className={s.label} htmlFor={`dg-g-${id}`}>
            {say("fGrade")}</label>
          <select id={`dg-g-${id}`} className={s.input} value={grade}
            onChange={(e) => setGrade(e.target.value)}>
            {p.grades.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>)}
      {who === "role" && (
        <div className={s.field}>
          <label className={s.label} htmlFor={`dg-r-${id}`}>
            {say("fRole")}</label>
          <select id={`dg-r-${id}`} className={s.input} value={role}
            onChange={(e) => setRole(e.target.value)}>
            {p.roles.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </div>)}
      <div className={s.field}>
        <label className={s.label} htmlFor={`dg-f-${id}`}>
          {say("fFrom")}</label>
        <input id={`dg-f-${id}`} className={s.input} type="date"
          value={from} onChange={(e) => setFrom(e.target.value)} />
      </div>
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.primary}`}
          disabled={from === ""}>{say("saveRule")}</button>
      </div>
    </form>
  );
}

/** `#/docgaps/rules`: the company's own list of mandatory documents. */
export function RulesPage() {
  const say = useSay();
  const { lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [edit, setEdit] = useState<string | null>(null);
  const act = mayAct(state);
  const me = personFor(data, state.role);
  const today = data.people.asOf;
  const people = data.people.people().filter((x) => x.status !== "left");
  const grades = [...new Set(people.map((x) => x.grade))]
    .sort((x, y) => x - y);
  const roles = [...new Set(people.map((x) => x.role.en))].sort();
  const base = { on: today, by: me };
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="dg-h">
      <PageHead id="dg-h" title={say("rulesTitle")}
        lede={say("rulesLede")} actions={(
          <a className={`${b.btn} ${b.secondary}`}
            href={hrefOf("docgaps")}>{say("title")}</a>)} />
      {!act && (
        <Card variant="tinted" tone="info" informational>
          <p className={s.notice} role="status">{say("readOnly")}</p>
        </Card>)}
      {state.dgRules.length === 0 && (
        <Card variant="tinted" tone="info" informational>
          <p className={s.notice} data-testid="dg-norules">
            {say("noRules")}</p>
        </Card>)}
      {act && (
        <Card container>
        <div className={s.block}>
          <p className={s.muted}>{say("starterNote")}</p>
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => {
                dispatch({ type: "dg-starter", ...base });
                toast.show(say("toastStarter"));
              }}>{say("starter")}</button>
          </div>
        </div>
        </Card>)}
      <ul className={s.list} data-testid="dg-rules">
        {state.dgRules.map((r) => (
          <Card as="li" container key={r.id} className={s.item}>
            <div className={s.line}>
              <strong className={r.active ? "" : s.off}>
                {kindWord(say, r.kind)}, {scopeWord(say, r.scope)}</strong>
              <span className={s.lineEnd}>
                {say("fFrom")} {formatDate(r.from, lang)}
                {" · "}{say("version", { n: r.version })}
                {!r.active && ` · ${say("off")}`}</span>
              {act && (
                <span className={s.row}>
                  <button type="button" className={`${b.btn} ${b.secondary}`}
                    aria-label={`${say("edit")}: ${kindWord(say, r.kind)}`}
                    onClick={() => setEdit(edit === r.id ? null : r.id)}>
                    {say("edit")}</button>
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    aria-label={`${r.active ? say("retire")
                      : say("restore")}: ${kindWord(say, r.kind)}`}
                    onClick={() => {
                      dispatch({ type: "dg-rule-active", id: r.id,
                        active: !r.active, ...base });
                      toast.show(say(r.active ? "toastRuleOff"
                        : "toastRuleOn"));
                    }}>{r.active ? say("retire") : say("restore")}
                  </button>
                </span>)}
            </div>
            {act && edit === r.id && (
              <RuleForm rule={r} today={today} grades={grades}
                roles={roles} onSave={(kind, scope, from) => {
                  dispatch({ type: "dg-rule-edit", id: r.id, kind, scope,
                    from, ...base });
                  toast.show(say("toastRule"));
                  setEdit(null);
                }} />)}
          </Card>))}
      </ul>
      {act && (
        <Card as="section" container labelledBy="dg-add">
        <div className={s.block}>
          <SectionHeader id="dg-add" title={say("addRule")} />
          <RuleForm rule={null} today={today} grades={grades}
            roles={roles} onSave={(kind, scope, from) => {
              dispatch({ type: "dg-rule-add", kind, scope, from, ...base });
              toast.show(say("toastRule"));
            }} />
        </div>
        </Card>)}
      <PageFoot />
    </section>
  );
}
