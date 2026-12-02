import { useState } from "react";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { countsOf, impactOf, isIsoDate, strengthOf, type Readiness,
  type Risk, type Successor } from "./model";
import { BenchDrawer, BenchPill, Field, href, ReadyChip, readOptions,
  riskOptions, Steps } from "./parts";
import { useSucc, type SuccApi } from "./use";
import s from "./succession.module.css";

/** The development action of a successor, with its due date. */
function ActionLine(p: { o: SuccApi; x: Successor }) {
  const { o, x } = p;
  return <span>{o.say("actionLine", { what: x.action ?? "",
    date: o.day(x.due ?? "") })}</span>;
}

function SuccessorRow(p: { o: SuccApi; x: Successor }) {
  const { o, x } = p;
  const { say, ext } = o;
  const [r, setR] = useState<Readiness>(x.readiness);
  const [note, setNote] = useState(x.note);
  const [act, setAct] = useState(x.action ?? "");
  const [due, setDue] = useState(x.due ?? "");
  const [why, setWhy] = useState("");
  const nine = ext ? o.nine(x.personId) : null;
  const change = (): void => {
    if (ext && act.trim() === "") return o.tell(say("needAction"));
    if (ext && !isIsoDate(due)) return o.tell(say("needDue"));
    if (r === x.readiness && note.trim() === x.note &&
      (!ext || (act.trim() === x.action && due === x.due))) {
      return o.tell(say("noChange"));
    }
    o.act({ kind: "ready", jobKey: x.jobKey, personId: x.personId,
      readiness: r, note: note.trim(), action: ext ? act.trim() : "",
      due: ext ? due : "" }, say("saved"));
  };
  return (
    <li className={s.row}>
      <span className={s.text}>
        <a className={`${s.link} ${s.head}`}
          href={href("person", x.personId)}>{o.name(x.personId)}</a>
        <span className={s.muted}>{say("grade", {
          code: o.grade(x.personId) })}, {say("rating", {
          word: o.ratingWord(x.personId) })}</span>
        <span><ReadyChip say={say} r={x.readiness} ext={ext} />{x.note !== ""
          && `: ${x.note}`}</span>
        {ext && <span className={s.muted}><ActionLine o={o} x={x} /></span>}
        {ext && <span className={s.muted}>{nine === null
          ? say("nineNone")
          : <>{say("nine", { box: nine.box })}{" "}
            <a className={s.link} href={nine.href}>
              {say("nineOpen")}</a></>}</span>}
        <span className={s.muted}>{say("nominatedBy", {
          name: o.name(x.stamp.by), date: o.day(x.stamp.on) })}</span>
      </span>
      {o.edit && (
        <span className={s.inline}>
          <Field label={say("readiness")} value={r}
            onChange={(v) => setR(v as Readiness)}
            options={readOptions(say, ext)} />
          <Field label={say("note")} value={note} onChange={setNote} />
          {ext && <Field label={say("action")} value={act}
            onChange={setAct} />}
          {ext && <Field label={say("due")} value={due} type="date"
            onChange={setDue} />}
          <Button variant="secondary" onClick={change}>
            {say("change")}</Button>
          <Field label={say("withdrawWhy")} value={why} onChange={setWhy} />
          <Button variant="quiet" onClick={() => {
            if (why.trim() === "") return o.tell(say("needReason"));
            o.act({ kind: "withdraw", jobKey: x.jobKey,
              personId: x.personId, reason: why.trim() },
            say("withdrawn"));
          }}>{say("withdraw")}</Button>
        </span>)}
    </li>
  );
}

/** `#/talent-succession/role/<jobKey>`: one critical role and bench. */
export function RolePage(p: { jobKey: string }) {
  const o = useSucc();
  const { say, view, ext } = o;
  const role = view.roles.find((r) => r.jobKey === p.jobKey);
  const [cand, setCand] = useState("");
  const [ready, setReady] = useState<Readiness>("soon");
  const [note, setNote] = useState("");
  const [act, setAct] = useState("");
  const [due, setDue] = useState("");
  const [reason, setReason] = useState(role?.reason ?? "");
  const [risk, setRisk] = useState<Risk>(role?.risk ?? "medium");
  const [impact, setImpact] = useState<Risk>(role === undefined
    ? "medium" : impactOf(role));
  const [impactWhy, setImpactWhy] = useState(role?.impactWhy ?? "");
  const [off, setOff] = useState("");
  const [open, setOpen] = useState(false);
  const back = { label: say("back"), href: href("map") };
  if (role === undefined) {
    return (
      <div className={`${t.page} ${s.page}`}>
        <PageHead title={o.title(p.jobKey)} back={back}
          lede={say("notCritical")} />
        <Steps o={o} />
      </div>);
  }
  const succ = view.successors.filter((x) => x.jobKey === p.jobKey);
  const st = strengthOf(countsOf(view, p.jobKey));
  const taken = new Set(succ.map((x) => x.personId));
  const holders = new Set(o.holders(p.jobKey));
  const pool = o.people.filter((x) => !taken.has(x.id) &&
    !holders.has(x.id));
  const pickCand = cand === "" ? pool[0]?.id ?? "" : cand;
  return (
    <div className={`${t.page} ${s.page}`}>
      <PageHead title={o.title(p.jobKey)} back={back}
        lede={`${o.dept(p.jobKey)}. ${say("risk")}: ${say(
          `k_${role.risk}`)}.${ext ? ` ${say("impact")}: ${say(
          `k_${impactOf(role)}`)}.` : ""}`}
        badge={<BenchPill level={st.level} />}
        actions={<Button variant="secondary" onClick={() => setOpen(true)}>
          {say("why")}</Button>} />
      <Card as="section" informational pad="md" className={s.section}>
        <SectionHeader title={say("critical")} />
        <p>{role.reason}</p>
        {ext && <p>{say("impactWhy")}: {role.impactWhy}</p>}
        <p className={s.muted}>{say("markedBy", { name: o.name(
          role.stamp.by), date: o.day(role.stamp.on) })}</p>
        <p className={s.muted}>{say("holders")}: {[...holders].map(
          o.name).join(", ")}</p>
      </Card>
      <Card as="section" labelledBy="sx-succ" container pad="md"
        className={s.section}>
        <SectionHeader id="sx-succ" title={say("successors")} />
        {succ.length === 0 ? <p className={s.muted}>{say("noSucc")}</p> : (
          <ul className={s.list}>
            {succ.map((x) => <SuccessorRow key={x.personId} o={o} x={x} />)}
          </ul>)}
      </Card>
      {o.edit && (<>
        <Card as="section" labelledBy="sx-nom" container pad="md"
          className={`${s.section} ${s.form}`}>
          <SectionHeader id="sx-nom" title={say("nominate")} />
          <Field label={say("person")} value={pickCand} onChange={setCand}
            options={pool.map((x) => [x.id, o.name(x.id)] as
              [string, string])} />
          <Field label={say("readiness")} value={ready}
            onChange={(v) => setReady(v as Readiness)}
            options={readOptions(say, ext)} />
          <Field label={say("note")} value={note} onChange={setNote} />
          {ext && <Field label={say("action")} value={act}
            onChange={setAct} />}
          {ext && <Field label={say("due")} value={due} type="date"
            onChange={setDue} />}
          <Button variant="primary" onClick={() => {
            if (pickCand === "") return;
            if (ext && act.trim() === "") return o.tell(say("needAction"));
            if (ext && !isIsoDate(due)) return o.tell(say("needDue"));
            if (o.act({ kind: "nominate", jobKey: p.jobKey,
              personId: pickCand, readiness: ready, note: note.trim(),
              action: ext ? act.trim() : "", due: ext ? due : "" },
            say("nominated"))) { setNote(""); setCand(""); setAct("");
              setDue(""); }
          }}>{say("nominateBtn")}</Button>
        </Card>
        <Card as="section" labelledBy="sx-edit" container pad="md"
          className={`${s.section} ${s.form}`}>
          <SectionHeader id="sx-edit" title={say("edit")} />
          <Field label={say("risk")} value={risk}
            onChange={(v) => setRisk(v as Risk)}
            options={riskOptions(say)} />
          <Field label={say("reason")} value={reason} onChange={setReason} />
          {ext && <>
            <Field label={say("impact")} value={impact}
              onChange={(v) => setImpact(v as Risk)}
              options={riskOptions(say)} />
            <Field label={say("impactWhy")} value={impactWhy}
              onChange={setImpactWhy} />
          </>}
          <Button variant="secondary" onClick={() => {
            if (reason.trim() === "" || (ext && impactWhy.trim() === "")) {
              return o.tell(say("needReason"));
            }
            if (reason.trim() === role.reason && risk === role.risk &&
              (!ext || (impact === impactOf(role) &&
                impactWhy.trim() === role.impactWhy))) {
              return o.tell(say("noChange"));
            }
            o.act({ kind: "edit", jobKey: p.jobKey, reason: reason.trim(),
              risk, impact: ext ? impact : impactOf(role),
              impactWhy: ext ? impactWhy.trim() : role.impactWhy ?? "" },
            say("saved"));
          }}>{say("save")}</Button>
        </Card>
        <Card as="section" labelledBy="sx-off" container pad="md"
          className={`${s.section} ${s.form}`}>
          <SectionHeader id="sx-off" title={say("unmark")} />
          <Field label={say("unmarkWhy")} value={off} onChange={setOff} />
          <Button variant="quiet" onClick={() => {
            if (off.trim() === "") return o.tell(say("needReason"));
            o.act({ kind: "unmark", jobKey: p.jobKey, reason: off.trim() },
              say("unmarked"));
          }}>{say("unmark")}</Button>
        </Card>
      </>)}
      <Steps o={o} />
      <BenchDrawer open={open} onClose={() => setOpen(false)}
        counts={st.counts} roleTitle={o.title(p.jobKey)} />
    </div>
  );
}
