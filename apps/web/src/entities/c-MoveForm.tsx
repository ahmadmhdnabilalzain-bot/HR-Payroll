import { sayWhy } from "./words";
import { useState } from "react";
import b from "../ui/button.module.css";
import { MoneyField } from "./c-bits";
import { isGroupPerson, parsePay } from "./c-moves";
import type { C } from "./c-use";
import { ENTITIES, GROUP_EMPLOYEES, entityOf } from "./data";
import { placeOf } from "./pay";
import { whyNotMove } from "./state";
import { CURRENCIES, MAIN_ENTITY } from "./types";
import { Card, SectionHeader } from "../ui/kit";
import s from "./moves.module.css";

/** Record a move: HR and the General manager. Append only. */
export function MoveForm(p: { c: C }) {
  const { c } = p;
  const { say, e } = c;
  const [who, setWho] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState(c.today);
  const [cc, setCc] = useState("");
  const [reason, setReason] = useState("");
  const [withPay, setWithPay] = useState(false);
  const [ccy, setCcy] = useState("AED");
  const [lines, setLines] = useState({ basic: "", housing: "",
    transport: "" });
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  if (!c.office) {
    return (
      <Card as="div" variant="tinted" tone="info" pad="sm" informational>
        <p className={s.line}>{say("c.f.readOnly")}</p>
      </Card>
    );
  }
  const centres = entityOf(to)?.costCentres ?? [];
  const centre = centres.some((x) => x.code === cc) ? cc
    : centres[0]?.code ?? "";
  const bankPerson = who !== "" && !isGroupPerson(who);
  const needPay = bankPerson && to !== "" && to !== MAIN_ENTITY;
  const payOn = needPay || withPay;
  const where = (id: string): string => {
    const g = GROUP_EMPLOYEES.find((x) => x.id === id);
    return c.entity(placeOf(e, id, g?.entityId ?? MAIN_ENTITY, "",
      c.today).entityId);
  };
  const submit = (): void => {
    setDone(false);
    const pay = payOn ? parsePay(ccy, lines.basic, lines.housing,
      lines.transport) : null;
    if (payOn && pay === null) {
      setMsg(say(needPay && lines.basic.trim() === "" ? "c.f.payNeeded"
        : "c.f.badPay"));
      return;
    }
    const why = whyNotMove(e, who, to, date, reason, centre, pay);
    if (why !== null) { setMsg(sayWhy(say, why)); return; }
    c.dispatch({ type: "ent-move", personId: who, to, effective: date,
      reason, costCentre: centre, pay, by: c.me, on: c.stamp() });
    setMsg(null);
    setDone(true);
    setReason("");
  };
  const people = c.data.people.people().filter((x) => x.status !== "left");
  return (
    <Card as="section" container pad="md" labelledBy="c-form">
      <SectionHeader level={2} id="c-form" title={say("c.f.title")} />
      <p className={s.muted}>{say("c.f.undo")}</p>
      <div className={s.grid2}>
        <label className={s.field}>{say("c.f.person")}
          <select value={who} onChange={(x) => setWho(x.target.value)}>
            <option value="">{say("c.f.pick")}</option>
            <optgroup label={say("c.f.group")}>
              {GROUP_EMPLOYEES.map((g) => <option key={g.id} value={g.id}>
                {say("c.f.now", { name: g.name[c.lang],
                  entity: where(g.id) })}</option>)}
            </optgroup>
            <optgroup label={say("c.f.bankPeople")}>
              {people.map((x) => <option key={x.id} value={x.id}>
                {say("c.f.now", { name: x.name[c.lang],
                  entity: where(x.id) })}</option>)}
            </optgroup>
          </select></label>
        <label className={s.field}>{say("c.f.to")}
          <select value={to} onChange={(x) => setTo(x.target.value)}>
            <option value="">{say("c.f.pickEntity")}</option>
            {ENTITIES.map((x) => <option key={x.id} value={x.id}>
              {c.entity(x.id)}</option>)}
          </select></label>
        <label className={s.field}>{say("c.f.date")}
          <input type="date" value={date}
            onChange={(x) => setDate(x.target.value)} /></label>
        <label className={s.field}>{say("c.f.cc")}
          <select value={centre} onChange={(x) => setCc(x.target.value)}>
            {centres.map((x) => <option key={x.code} value={x.code}>
              {x.code}, {x.name[c.lang]}</option>)}
          </select></label>
      </div>
      <label className={s.field}>{say("c.f.reason")}
        <input value={reason} maxLength={200}
          onChange={(x) => setReason(x.target.value)} /></label>
      {needPay ? <p className={s.muted}>{say("c.f.payNeeded")}</p> : (
        <label className={s.check}>
          <input type="checkbox" checked={withPay}
            onChange={(x) => setWithPay(x.target.checked)} />
          {say("c.f.setPay")}</label>)}
      {payOn && (
        <div className={s.grid2}>
          <label className={s.field}>{say("c.f.ccy")}
            <select value={ccy} onChange={(x) => setCcy(x.target.value)}>
              {CURRENCIES.map((k) => <option key={k}>{k}</option>)}
            </select></label>
          <MoneyField label={say("c.f.basic")} value={lines.basic}
            onChange={(v) => setLines({ ...lines, basic: v })} />
          <MoneyField label={say("c.f.housing")} value={lines.housing}
            onChange={(v) => setLines({ ...lines, housing: v })} />
          <MoneyField label={say("c.f.transport")}
            value={lines.transport}
            onChange={(v) => setLines({ ...lines, transport: v })} />
        </div>)}
      {msg !== null && <p role="alert" className={s.error}>{msg}</p>}
      {done && <p role="status" className={s.muted}>{say("c.f.done")}</p>}
      <p><button type="button" className={`${b.btn} ${b.primary}`}
        onClick={submit}>{say("c.f.submit")}</button></p>
    </Card>
  );
}
