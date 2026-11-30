import { useState } from "react";
import { Button } from "../../ui/Button";
import { PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { countsOf, strengthOf, type Readiness, type Risk, type Successor }
  from "./model";
import { BenchDrawer, BenchPill, Field, href, readOptions, readWord,
  riskOptions, Steps } from "./parts";
import { useSucc, type SuccApi } from "./use";
import s from "./succession.module.css";

function SuccessorRow(p: { o: SuccApi; x: Successor }) {
  const { o, x } = p;
  const { say } = o;
  const [r, setR] = useState<Readiness>(x.readiness);
  const [note, setNote] = useState(x.note);
  const [why, setWhy] = useState("");
  return (
    <li className={s.row}>
      <span className={s.text}>
        <a className={`${s.link} ${s.head}`}
          href={href("person", x.personId)}>{o.name(x.personId)}</a>
        <span className={s.muted}>{say("grade", {
          code: o.grade(x.personId) })}, {say("rating", {
          word: o.ratingWord(x.personId) })}</span>
        <span>{readWord(say, x.readiness)}{x.note !== "" && `: ${x.note}`}
        </span>
        <span className={s.muted}>{say("nominatedBy", {
          name: o.name(x.stamp.by), date: o.day(x.stamp.on) })}</span>
      </span>
      {o.edit && (
        <span className={s.inline}>
          <Field label={say("readiness")} value={r}
            onChange={(v) => setR(v as Readiness)}
            options={readOptions(say)} />
          <Field label={say("note")} value={note} onChange={setNote} />
          <Button variant="secondary" onClick={() => {
            if (r === x.readiness && note.trim() === x.note) {
              return o.tell(say("noChange"));
            }
            o.act({ kind: "ready", jobKey: x.jobKey,
              personId: x.personId, readiness: r, note: note.trim() },
            say("saved"));
          }}>{say("change")}</Button>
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
  const { say, view } = o;
  const role = view.roles.find((r) => r.jobKey === p.jobKey);
  const [cand, setCand] = useState("");
  const [ready, setReady] = useState<Readiness>("soon");
  const [note, setNote] = useState("");
  const [reason, setReason] = useState(role?.reason ?? "");
  const [risk, setRisk] = useState<Risk>(role?.risk ?? "medium");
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
          `k_${role.risk}`)}.`}
        badge={<BenchPill level={st.level} />}
        actions={<Button variant="secondary" onClick={() => setOpen(true)}>
          {say("why")}</Button>} />
      <section className={s.section}>
        <h2 className={s.h2}>{say("critical")}</h2>
        <p>{role.reason}</p>
        <p className={s.muted}>{say("markedBy", { name: o.name(
          role.stamp.by), date: o.day(role.stamp.on) })}</p>
        <p className={s.muted}>{say("holders")}: {[...holders].map(
          o.name).join(", ")}</p>
      </section>
      <section className={s.section} aria-labelledby="sx-succ">
        <h2 id="sx-succ" className={s.h2}>{say("successors")}</h2>
        {succ.length === 0 ? <p className={s.muted}>{say("noSucc")}</p> : (
          <ul className={s.list}>
            {succ.map((x) => <SuccessorRow key={x.personId} o={o} x={x} />)}
          </ul>)}
      </section>
      {o.edit && (<>
        <section className={s.form} aria-labelledby="sx-nom">
          <h2 id="sx-nom" className={s.h2}>{say("nominate")}</h2>
          <Field label={say("person")} value={pickCand} onChange={setCand}
            options={pool.map((x) => [x.id, o.name(x.id)] as
              [string, string])} />
          <Field label={say("readiness")} value={ready}
            onChange={(v) => setReady(v as Readiness)}
            options={readOptions(say)} />
          <Field label={say("note")} value={note} onChange={setNote} />
          <Button variant="primary" onClick={() => {
            if (pickCand === "") return;
            if (o.act({ kind: "nominate", jobKey: p.jobKey,
              personId: pickCand, readiness: ready, note: note.trim() },
            say("nominated"))) { setNote(""); setCand(""); }
          }}>{say("nominateBtn")}</Button>
        </section>
        <section className={s.form} aria-labelledby="sx-edit">
          <h2 id="sx-edit" className={s.h2}>{say("edit")}</h2>
          <Field label={say("risk")} value={risk}
            onChange={(v) => setRisk(v as Risk)}
            options={riskOptions(say)} />
          <Field label={say("reason")} value={reason} onChange={setReason} />
          <Button variant="secondary" onClick={() => {
            if (reason.trim() === "") return o.tell(say("needReason"));
            if (reason.trim() === role.reason && risk === role.risk) {
              return o.tell(say("noChange"));
            }
            o.act({ kind: "edit", jobKey: p.jobKey, reason: reason.trim(),
              risk }, say("saved"));
          }}>{say("save")}</Button>
        </section>
        <section className={s.form} aria-labelledby="sx-off">
          <h2 id="sx-off" className={s.h2}>{say("unmark")}</h2>
          <Field label={say("unmarkWhy")} value={off} onChange={setOff} />
          <Button variant="quiet" onClick={() => {
            if (off.trim() === "") return o.tell(say("needReason"));
            o.act({ kind: "unmark", jobKey: p.jobKey, reason: off.trim() },
              say("unmarked"));
          }}>{say("unmark")}</Button>
        </section>
      </>)}
      <Steps o={o} />
      <BenchDrawer open={open} onClose={() => setOpen(false)}
        counts={st.counts} roleTitle={o.title(p.jobKey)} />
    </div>
  );
}
