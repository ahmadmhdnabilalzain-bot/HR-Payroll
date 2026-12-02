import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import { tenantConfig } from "../tenant/tenant";
import { buttonClass } from "../ui/Button";
import { Card } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { AmountInput, crumb, Page, Rules, Tabs, WhyLine } from "./Bits";
import { CLAUSES, TEMPLATES, templateForKind, templateOf } from "./clauses";
import { addDays, endOfTerm, noticeDate, termMonths } from "./dates";
import { countExplain } from "./explain";
import { KINDS, type ContractFields, type Kind } from "./model";
import { fieldsOk, type Why } from "./plan";
import type { Contracts } from "./useContracts";
import { plainAmt, tryAmt } from "./util";
import type { WordKey } from "./words";
import { contractOf } from "./world";
import s from "./contracts.module.css";

function blank(c: Contracts, tplId: string): ContractFields {
  const p = c.data.people.personas();
  const tpl = templateOf(tplId) ?? templateForKind("customer");
  const start = c.today;
  return { titleEn: "", titleAr: "", kind: tpl.kind,
    ownParty: tenantConfig().identity.name, counterparty: "",
    ownerId: c.settings.ownerRole === "gm" ? p.gmId : p.hrId,
    startOn: start, endOn: endOfTerm(start, tpl.months), autoRenew: false,
    renewalOn: "", noticeDays: tpl.noticeDays, value: null,
    templateId: tpl.id, clauseIds: [...tpl.clauses], note: "" };
}

/** `#/contracts/new` and `#/contracts/contract/<id>/edit`. */
export function ContractForm(p: { c: Contracts; id: string;
  tpl?: string }) {
  const { c } = p;
  const { say } = c;
  const toast = useToast();
  const was = p.id === "" ? undefined : contractOf(c.st, p.id);
  const [f, setF] = useState<ContractFields>(was === undefined
    ? blank(c, p.tpl ?? "")
    : { titleEn: was.titleEn, titleAr: was.titleAr, kind: was.kind,
      ownParty: was.ownParty, counterparty: was.counterparty,
      ownerId: was.ownerId, startOn: was.startOn, endOn: was.endOn,
      autoRenew: was.autoRenew, renewalOn: was.renewalOn,
      noticeDays: was.noticeDays, value: was.value,
      templateId: was.templateId, clauseIds: [...was.clauseIds],
      note: was.note });
  const [amt, setAmt] = useState(f.value === null ? "" : plainAmt(f.value));
  const [days, setDays] = useState(String(f.noticeDays));
  const typed = amt.trim() === "" ? null : tryAmt(amt);
  const n = /^\d{1,3}$/.test(days.trim()) ? Number(days) : -1;
  const next: ContractFields = { ...f, noticeDays: n, value:
    f.kind === "employee" ? null : typed };
  const bad = amt.trim() !== "" && typed === null && f.kind !== "employee";
  const r = fieldsOk(next);
  const why: Why | null = bad ? "value" : r.ok ? null : r.why;
  const touched = f.titleEn !== "" || f.counterparty !== "";
  const people = c.data.people.people();
  const editable = was === undefined || was.stored === "draft" ||
    was.stored === "declined";
  if (!c.canWork) return <Page title={say("na.title")}>
    <p className={s.muted}>{say("na.body")}</p></Page>;
  if (p.id !== "" && was === undefined) {
    return <Page title={say("con.gone")}>{crumb(c, "reg.back",
      ["register"])}</Page>;
  }
  if (!editable) return <Page title={say("form.locked")}>
    {crumb(c, "reg.back", ["register"])}
    <p className={s.muted}>{say("form.lockedBody")}</p></Page>;
  const set = (x: Partial<ContractFields>): void => setF({ ...f, ...x });
  const pickKind = (k: Kind): void => {
    const t = templateForKind(k);
    set({ kind: k, templateId: t.id, clauseIds: [...t.clauses],
      endOn: endOfTerm(f.startOn, t.months) });
    setDays(String(t.noticeDays));
    if (k === "employee") setAmt("");
  };
  const pickTpl = (id: string): void => {
    const t = templateOf(id);
    set(t === undefined ? { templateId: "" } : { templateId: id,
      clauseIds: [...t.clauses] });
  };
  const toggle = (id: string): void => set({ clauseIds:
    f.clauseIds.includes(id) ? f.clauseIds.filter((x) => x !== id)
      : CLAUSES.filter((x) => x.id === id || f.clauseIds.includes(x.id))
        .map((x) => x.id) });
  const save = (): void => {
    if (!r.ok) return;
    const id = was === undefined ? `con-${c.st.next.contract}` : was.id;
    c.act({ type: "con-save", id: was?.id ?? "", fields: next, by: c.me,
      on: c.today });
    toast.show(say(was === undefined ? "form.added" : "form.saved"));
    navigate("contracts", "contract", id);
  };
  const valid = r.ok && f.startOn !== "" && f.endOn >= f.startOn;
  return (
    <Page title={say(was === undefined ? "form.addTitle"
      : "form.editTitle")}>
      <Tabs at="" c={c} />
      {crumb(c, "reg.back", ["register"])}
      <Rules say={say} ex={countExplain({ say, id: "contracts-form",
        title: say("form.addTitle"), subject: say("x.subject"),
        summary: say("form.summary"), items: [say("form.item1"),
          say("form.item2"), say("form.item3")],
        rules: ["x.r.term", "x.r.nopost"] })} />
      <Card pad="lg">
      <form className={s.form} onSubmit={(e) => { e.preventDefault();
        save(); }}>
        <label className={s.field}>{say("form.titleEn")}
          <input value={f.titleEn} onChange={(e) =>
            set({ titleEn: e.target.value })} /></label>
        <label className={s.field}>{say("form.titleAr")}
          <input value={f.titleAr} dir="rtl" onChange={(e) =>
            set({ titleAr: e.target.value })} /></label>
        <div className={s.grid2}>
          <label className={s.field}>{say("form.kind")}
            <select value={f.kind} onChange={(e) =>
              pickKind(e.target.value as Kind)}>
              {KINDS.map((k) => <option key={k} value={k}>
                {say(`kind.${k}` as WordKey)}</option>)}
            </select></label>
          <label className={s.field}>{say("form.template")}
            <select value={f.templateId} onChange={(e) =>
              pickTpl(e.target.value)}>
              <option value="">{say("form.noTemplate")}</option>
              {TEMPLATES.map((t) => <option key={t.id} value={t.id}>
                {t.title[c.lang]}</option>)}
            </select></label>
        </div>
        <div className={s.grid2}>
          <label className={s.field}>{say("form.own")}
            <input value={f.ownParty} onChange={(e) =>
              set({ ownParty: e.target.value })} /></label>
          <label className={s.field}>{say("form.counterparty")}
            <input value={f.counterparty} onChange={(e) =>
              set({ counterparty: e.target.value })} /></label>
        </div>
        <label className={s.field}>{say("form.owner")}
          <select value={f.ownerId} onChange={(e) =>
            set({ ownerId: e.target.value })}>
            {people.map((x) => <option key={x.id} value={x.id}>
              {x.name[c.lang]}</option>)}
          </select></label>
        <div className={s.grid2}>
          <label className={s.field}>{say("form.start")}
            <input type="date" value={f.startOn} dir="ltr"
              onChange={(e) => set({ startOn: e.target.value })} /></label>
          <label className={s.field}>{say("form.end")}
            <input type="date" value={f.endOn} dir="ltr"
              onChange={(e) => set({ endOn: e.target.value })} /></label>
        </div>
        <label className={s.check}>
          <input type="checkbox" checked={f.autoRenew} onChange={(e) =>
            set({ autoRenew: e.target.checked })} />
          {say("form.auto")}</label>
        <div className={s.grid2}>
          <label className={s.field}>{say("form.renewalOn")}
            <input type="date" value={f.renewalOn} dir="ltr"
              onChange={(e) => set({ renewalOn: e.target.value })} />
          </label>
          <label className={s.field}>{say("form.notice")}
            <input value={days} inputMode="numeric" dir="ltr"
              onChange={(e) => setDays(e.target.value)} /></label>
        </div>
        {valid && <p className={s.muted}>{say("form.derived", {
          months: termMonths(f.startOn, f.endOn),
          notice: c.day(noticeDate(f.endOn, n)),
          renewal: c.day(f.renewalOn !== "" ? f.renewalOn
            : addDays(f.endOn, 1)) })}</p>}
        {f.kind === "employee" ? <p className={s.note}>
          {say("form.noPay")}</p>
          : <AmountInput label={say("form.value")} value={amt}
            onChange={setAmt} placeholder="0.00" />}
        <p className={s.muted}>{say("form.valueNote")}</p>
        <label className={s.field}>{say("form.note")}
          <textarea value={f.note} onChange={(e) =>
            set({ note: e.target.value })} /></label>
        <fieldset className={s.fieldset}>
          <legend>{say("form.clauses")}</legend>
          <p className={s.muted}>{say("lib.note")}</p>
          {CLAUSES.map((x) => (
            <label key={x.id} className={s.check}>
              <input type="checkbox" checked={f.clauseIds.includes(x.id)}
                onChange={() => toggle(x.id)} />
              {x.title[c.lang]}</label>))}
        </fieldset>
        <WhyLine why={touched ? why : null} say={say} />
        <div className={s.actions}>
          <button type="submit" className={buttonClass("primary")}
            disabled={why !== null}>{say("form.save")}</button>
          <a className={buttonClass("secondary")}
            href={hrefOf("contracts", "register")}>
            {say("form.cancel")}</a>
        </div>
      </form>
      </Card>
    </Page>
  );
}
