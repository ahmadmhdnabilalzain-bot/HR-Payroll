import { sayWhy } from "./words";
import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { EntityPicker, Page } from "./b-Page";
import { PayRows } from "./b-PayRows";
import { PaySet } from "./b-PaySet";
import { payOrMissing, startEntity } from "./b-fx";
import { useFx } from "./b-use";
import { entityNow } from "./pay";
import { whyNotPost } from "./state";
import { GROUP_MONTH } from "./data";
import { MAIN_ENTITY } from "./types";
import { Card, SectionHeader } from "../ui/kit";
import s from "./fx.module.css";

/** `#/entities/pay`: one entity's month of pay, in each person's paid
 * currency and in the entity's own, with Post this month. */
export function PayMonth() {
  const fx = useFx();
  const { say, es, access, day } = fx;
  const [id, setId] = useState(startEntity(es.active, false));
  const [editing, setEditing] = useState<string | null>(null);
  const entity = entityNow(es, id);
  const pay = payOrMissing(es, id, GROUP_MONTH);
  const posted = es.posts.find((x) => x.entityId === id &&
    x.month === GROUP_MONTH);
  const why = whyNotPost(es, id, GROUP_MONTH);
  return (
    <Page title={say("b.pay.title")}>
      <p className={s.muted}>{say("b.pay.lede", { month: GROUP_MONTH })}</p>
      <p className={s.muted}>{say("b.pay.bank")}{" "}
        <a href={hrefOf("pay-run")}>{say("b.pay.bankLink")}</a></p>
      <div className={s.bar}>
        <EntityPicker label={say("nav.entity")} value={id} bank={false}
          onChange={(v) => { setId(v); setEditing(null); }} />
      </div>
      {entity === undefined || id === MAIN_ENTITY ? null :
        "missing" in pay ? (
          <Card as="div" variant="tinted" tone="attention" pad="sm"
            container>
            <p role="status" className={s.line}>{say("b.pay.missing",
              { ccy: pay.missing, date: day(pay.date) })}{" "}
              <a href={hrefOf("entities", "rates")}>
                {say("b.pay.addRate")}</a></p>
          </Card>
        ) : <>
          <p className={s.muted}>{say("b.pay.dates", {
            cut: day(pay.cutOff), pay: day(pay.payDate),
            ccy: pay.base })}</p>
          <PayRows fx={fx} entity={entity} pay={pay}
            onSet={access.money ? setEditing : null} />
          {editing !== null && <PaySet fx={fx} personId={editing}
            onDone={() => setEditing(null)} />}
        </>}
      {posted !== undefined ? (
        <Card as="section" container ariaLabel={say("b.pay.posted")}
          pad="md">
          <SectionHeader level={2} title={say("b.pay.posted")} />
          <p className={s.muted}>{say("b.pay.postedBy",
            { id: posted.id, who: fx.name(posted.by),
              on: day(posted.on) })}</p>
          <ul>{posted.journals.map((j) => (
            <li key={j.id}><a className={s.link}
              href={hrefOf("entities", "ledger", id)}>{j.id}</a></li>))}</ul>
        </Card>
      ) : access.money && (
        <p>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={why !== null} aria-describedby="b-post-why"
            onClick={() => fx.act({ type: "ent-pay-post", entityId: id,
              month: GROUP_MONTH, by: fx.me, on: fx.stamp() })}>
            {say("b.pay.post")}</button>
          {why !== null && <span id="b-post-why" className={s.muted}>
            {" "}{sayWhy(say, why)}</span>}
        </p>
      )}
    </Page>
  );
}
