import { useState } from "react";
import { Button } from "../../ui/Button";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { isIsoDate, isOverdue } from "./model";
import { Field, href, Steps } from "./parts";
import { useSucc, type SuccApi } from "./use";
import s from "./succession.module.css";

/** The review date of a pool: the date, or none, and an overdue flag. */
function ReviewLine(p: { o: SuccApi; review: string | null | undefined }) {
  const { o } = p;
  const review = p.review ?? null;
  const late = isOverdue(review, o.data.people.asOf);
  return (
    <span className={s.inline}>
      <span className={s.muted}>{review === null ? o.say("noReview")
        : o.say("reviewOn", { date: o.day(review) })}</span>
      {late && <StatusChip tone="attention">
        {o.say("overdue")}</StatusChip>}
    </span>
  );
}

/** `#/talent-succession/pools`: the named pools and a form for a new. */
export function Pools() {
  const o = useSucc();
  const { say, view } = o;
  const [name, setName] = useState("");
  const [purpose, setPurpose] = useState("");
  return (
    <div className={`${t.page} ${s.page}`}>
      <PageHead title={say("poolsTitle")} lede={say("poolsLede")} />
      {view.pools.length === 0 ? <p className={s.muted}>{say("noPools")}</p>
        : (
          <Card container pad="md" className={s.section}>
            <ul className={s.list} aria-label={say("poolsTitle")}>
              {view.pools.map((x) => (
                <li key={x.id} className={s.row}>
                  <span className={s.text}>
                    <a className={`${s.link} ${s.head}`}
                      href={href("pool", x.id)}>{x.name}</a>
                    <span className={s.muted}>{x.purpose}</span>
                    {o.ext && <ReviewLine o={o} review={x.review} />}
                  </span>
                  <span>{say("members", { n: view.members.filter((m) =>
                    m.poolId === x.id).length })}</span>
                </li>))}
            </ul>
          </Card>)}
      {o.edit && (
        <Card as="section" labelledBy="sx-newpool" container pad="md"
          className={`${s.section} ${s.form}`}>
          <SectionHeader id="sx-newpool" title={say("newPool")} />
          <Field label={say("poolName")} value={name} onChange={setName} />
          <Field label={say("poolPurpose")} value={purpose}
            onChange={setPurpose} />
          <Button variant="primary" onClick={() => {
            if (name.trim() === "") return o.tell(say("needReason"));
            if (o.act({ kind: "pool", name, purpose: purpose.trim() },
              say("poolMade"))) { setName(""); setPurpose(""); }
          }}>{say("createPool")}</Button>
        </Card>)}
      <Steps o={o} />
    </div>
  );
}

/** `#/talent-succession/pool/<id>`: members, add, remove with reason. */
export function PoolPage(p: { id: string }) {
  const o = useSucc();
  const { say, view } = o;
  const pool = view.pools.find((x) => x.id === p.id);
  const [cand, setCand] = useState("");
  const [why, setWhy] = useState("");
  const [drop, setDrop] = useState<Record<string, string>>({});
  const [due, setDue] = useState("");
  const back = { label: say("poolsBack"), href: href("pools") };
  if (pool === undefined) {
    return (
      <div className={`${t.page} ${s.page}`}>
        <PageHead title={say("poolsTitle")} back={back}
          lede={say("noPools")} />
        <Steps o={o} />
      </div>);
  }
  const mem = view.members.filter((m) => m.poolId === p.id);
  const inPool = new Set(mem.map((m) => m.personId));
  const rest = o.people.filter((x) => !inPool.has(x.id));
  const pick = cand === "" ? rest[0]?.id ?? "" : cand;
  return (
    <div className={`${t.page} ${s.page}`}>
      <PageHead title={pool.name} lede={pool.purpose} back={back} />
      {o.ext && (
        <Card as="section" labelledBy="sx-rev" container pad="md"
          className={s.section}>
          <SectionHeader id="sx-rev" title={say("reviewDate")} />
          <ReviewLine o={o} review={pool.review} />
          <p className={s.muted}>{say("reviewRule")}</p>
          {o.edit && (
            <div className={s.inline}>
              <Field label={say("reviewDate")} value={due} type="date"
                onChange={setDue} />
              <Button variant="secondary" onClick={() => {
                if (!isIsoDate(due)) return o.tell(say("needDue"));
                if (o.act({ kind: "review", poolId: p.id, due },
                  say("reviewed"))) setDue("");
              }}>{say("reviewSet")}</Button>
            </div>)}
        </Card>)}
      {mem.length === 0 ? <p className={s.muted}>{say("noMembers")}</p> : (
        <Card container pad="md" className={s.section}>
          <ul className={s.list}>
            {mem.map((m) => (
              <li key={m.personId} className={s.row}>
                <span className={s.text}>
                  <a className={`${s.link} ${s.head}`}
                    href={href("person", m.personId)}>{o.name(m.personId)}</a>
                  <span className={s.muted}>{say("grade", {
                    code: o.grade(m.personId) })}, {m.reason}</span>
                  <span className={s.muted}>{say("addedBy", { name: o.name(
                    m.stamp.by), date: o.day(m.stamp.on) })}</span>
                </span>
                {o.edit && (
                  <span className={s.inline}>
                    <Field label={say("removeWhy")}
                      value={drop[m.personId] ?? ""}
                      onChange={(v) => setDrop({ ...drop,
                        [m.personId]: v })} />
                    <Button variant="quiet" onClick={() => {
                      const r = (drop[m.personId] ?? "").trim();
                      if (r === "") return o.tell(say("needReason"));
                      o.act({ kind: "drop", poolId: p.id,
                        personId: m.personId, reason: r }, say("removed"));
                    }}>{say("remove")}</Button>
                  </span>)}
              </li>))}
          </ul>
        </Card>)}
      {o.edit && (<>
        <Card as="section" labelledBy="sx-addm" container pad="md"
          className={`${s.section} ${s.form}`}>
          <SectionHeader id="sx-addm" title={say("addMember")} />
          <Field label={say("person")} value={pick} onChange={setCand}
            options={rest.map((x) => [x.id, o.name(x.id)] as
              [string, string])} />
          <Field label={say("reasonAny")} value={why} onChange={setWhy} />
          <Button variant="primary" onClick={() => {
            if (pick === "") return;
            if (why.trim() === "") return o.tell(say("needReason"));
            if (o.act({ kind: "add", poolId: p.id, personId: pick,
              reason: why.trim() }, say("added"))) {
              setWhy(""); setCand("");
            }
          }}>{say("addBtn")}</Button>
        </Card>
        <Button variant="quiet" onClick={() => o.act({ kind: "pool-close",
          poolId: p.id }, say("poolClosed"))}>{say("closePool")}</Button>
      </>)}
      <Steps o={o} />
    </div>
  );
}
