import { useState } from "react";
import { cleanIban, ibanValid, maskIbanTail, sampleIban }
  from "../demo/data/governance";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { buttonClass } from "../ui/Button";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { DeclineReason } from "../ui/decline/DeclineReason";
import { useToast } from "../ui/Toast";
import { Amt, crumb, Page, Status, Tabs } from "./Bits";
import { mayWork } from "./access";
import { billTotal } from "./bills";
import type { SupplierFields } from "./model";
import { fmtTrn } from "./util";
import { usePay, type Pay } from "./usePay";
import { bankOf, pendingChange, supplierOf } from "./world";
import s from "./payables.module.css";

const hintOf = (pay: Pay, id: string): string => {
  const acct = bankOf(pay.w, id);
  const wait = pendingChange(pay.w, id);
  if (wait !== undefined) return pay.say("sup.acctWaiting");
  return acct === null ? pay.say("sup.noAcct")
    : `${acct.bankName}, ${maskIbanTail(acct.iban)}`;
};

/** `#/payables/suppliers`: every supplier and where its payment account is. */
export function SupplierList(p: { pay: Pay }) {
  const { pay } = p;
  const { say, w } = pay;
  const work = mayWork(pay.seat);
  const changes = w.suppliers.filter((x) =>
    pendingChange(w, x.id) !== undefined).length;
  return (
    <Page title={say("sup.title")} lede={say("sup.intro")}
      state={changes > 0
        ? { word: say("ps.waiting", { n: changes }), tone: "warning" }
        : { word: say("ps.suppliers", { n: w.suppliers.length }) }}
      actions={work ? <a className={buttonClass("primary")}
        href={hrefOf("payables", "suppliers", "new")}>{say("sup.add")}</a>
        : undefined}>
      <Tabs at="suppliers" say={say} />
      <ul className={s.rows}>
        {w.suppliers.map((x) => {
          const bills = w.bills.filter((y) => y.supplierId === x.id);
          const wait = pendingChange(w, x.id) !== undefined;
          return (
            <li key={x.id} className={s.row}>
              <div className={s.rowMain}>
                <a href={hrefOf("payables", "suppliers", x.id)}>
                  <strong>{pay.lang === "ar" && x.nameAr !== "" ? x.nameAr
                    : x.name}</strong></a>
                <span className={s.muted}>{x.trn === "" ? say("sup.noTrn")
                  : `${say("sup.trn")} ${fmtTrn(x.trn)}`}</span>
                <span className={s.muted}>{hintOf(pay, x.id)}</span>
                <span className={s.muted}>
                  {bills.length === 1 ? say("sup.billCount1")
                  : say("sup.billCount", { n: bills.length })}</span>
              </div>
              <Status state={wait ? "waiting" : "booked"}
                word={wait ? say("st.waiting") : say("sup.active")} />
            </li>);
        })}
      </ul>
    </Page>
  );
}

interface FormProps { pay: Pay; fromDraft?: string }

/** `#/payables/suppliers/new`: add a supplier, with its payment account. */
export function SupplierForm(p: FormProps) {
  const { pay } = p;
  const { say, state } = pay;
  const toast = useToast();
  const seed = p.fromDraft === undefined ? undefined
    : state.drafts.find((d) => d.id === p.fromDraft);
  const v = seed?.values ?? {};
  const [f, setF] = useState<SupplierFields>({ name: v.supplier ?? "",
    nameAr: "", trn: (v.trn ?? "").replace(/\D/g, ""),
    address: v.address ?? "" });
  const [iban, setIban] = useState((v.iban ?? "").replace(/\s+/g, ""));
  const [inst, setInst] = useState("");
  const [why, setWhy] = useState(iban === "" ? "" : say("sup.whyDefault"));
  const [tried, setTried] = useState(false);
  const trnBad = f.trn !== "" && !/^\d{15}$/.test(f.trn);
  const ibanClean = cleanIban(iban);
  const ibanBad = ibanClean !== "" && !ibanValid(ibanClean);
  const dupTrn = f.trn !== "" && pay.w.suppliers.some((x) => x.trn === f.trn);
  const bankGiven = ibanClean !== "";
  const problems = [f.name.trim() === "" ? say("sup.errName") : "",
    trnBad ? say("sup.errTrn") : "", dupTrn ? say("sup.errDupTrn") : "",
    ibanBad ? say("sup.errIban") : "",
    bankGiven && inst.trim() === "" ? say("sup.errInst") : "",
    bankGiven && why.trim().length < 3 ? say("sup.errWhy") : ""]
    .filter((x) => x !== "");
  const save = (): void => {
    setTried(true);
    if (problems.length > 0) return;
    const id = `sup-${state.payables.next.supplier}`;
    pay.act({ type: "pay-supplier-add", fields: f, by: pay.me,
      on: pay.today, acct: bankGiven ? { acct: { iban: ibanClean,
        bankName: inst }, reason: why } : null });
    toast.show(say("sup.added"));
    navigate("payables", "suppliers", id);
  };
  return (
    <Page title={say("sup.addTitle")}>
      <Tabs at="suppliers" say={say} />
      {crumb(pay, "sup.back", ["suppliers"])}
      {seed !== undefined && <p className={s.note}>{say("sup.fromDoc")}</p>}
      <form className={s.form} onSubmit={(e) => { e.preventDefault();
        save(); }}>
        <label className={s.field}>{say("sup.name")}
          <input value={f.name} onChange={(e) =>
            setF({ ...f, name: e.target.value })} /></label>
        <label className={s.field}>{say("sup.nameAr")}
          <input value={f.nameAr} dir="rtl" onChange={(e) =>
            setF({ ...f, nameAr: e.target.value })} /></label>
        <label className={s.field}>{say("sup.trn")}
          <input value={fmtTrn(f.trn)} inputMode="numeric" onChange={(e) =>
            setF({ ...f, trn: e.target.value.replace(/\s+/g, "") })} />
        </label>
        <label className={s.field}>{say("sup.address")}
          <input value={f.address} onChange={(e) =>
            setF({ ...f, address: e.target.value })} /></label>
        <h2 className={s.h2}>{say("sup.acctTitle")}</h2>
        <p className={s.muted}>{say("sup.acctRule")}</p>
        <label className={s.field}>{say("sup.iban")}
          <input value={iban} onChange={(e) => setIban(e.target.value)}
            dir="ltr" /></label>
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setIban(sampleIban(21 + state.payables.next
              .supplier))}>{say("sup.sampleIban")}</button>
          <span className={s.muted}>{say("sup.sampleNote")}</span>
        </div>
        <label className={s.field}>{say("sup.instName")}
          <input value={inst} onChange={(e) => setInst(e.target.value)} />
        </label>
        <label className={s.field}>{say("sup.why")}
          <input value={why} onChange={(e) => setWhy(e.target.value)} />
        </label>
        {tried && problems.length > 0 && (
          <ul className={s.checks} role="alert">
            {problems.map((x) => <li key={x}>{x}</li>)}
          </ul>)}
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("sup.save")}</button>
          <a className={`${b.btn} ${b.quiet}`}
            href={hrefOf("payables", "suppliers")}>{say("cancel")}</a>
        </div>
      </form>
    </Page>
  );
}

/** `#/payables/suppliers/<id>`: one supplier, its payment account history. */
export function SupplierPage(p: { pay: Pay; id: string }) {
  const { pay } = p;
  const { say, w } = pay;
  const toast = useToast();
  const sup = supplierOf(w, p.id);
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState<SupplierFields>({ name: sup?.name ?? "",
    nameAr: sup?.nameAr ?? "", trn: sup?.trn ?? "",
    address: sup?.address ?? "" });
  const [iban, setIban] = useState("");
  const [inst, setInst] = useState("");
  const [why, setWhy] = useState("");
  const [err, setErr] = useState("");
  if (sup === undefined) {
    return <Page title={say("sup.title")}><Tabs at="suppliers" say={say} />
      <p className={s.muted}>{say("sup.gone")}</p></Page>;
  }
  const work = mayWork(pay.seat);
  const now = bankOf(w, sup.id);
  const wait = pendingChange(w, sup.id);
  const history = w.changes.filter((c) => c.supplierId === sup.id).reverse();
  const bills = w.bills.filter((x) => x.supplierId === sup.id);
  const requestChange = (): void => {
    const c = cleanIban(iban);
    if (!ibanValid(c)) return setErr(say("sup.errIban"));
    if (inst.trim() === "") return setErr(say("sup.errInst"));
    if (why.trim().length < 3) return setErr(say("sup.errWhy"));
    if (now?.iban === c) return setErr(say("sup.errSame"));
    setErr("");
    pay.act({ type: "pay-acct-request", supplierId: sup.id,
      acct: { iban: c, bankName: inst }, reason: why, by: pay.me,
      on: pay.today });
    setIban(""); setInst(""); setWhy("");
    toast.show(say("sup.changeSent"));
  };
  const undo = (id: string): void => pay.act({ type: "pay-acct-undo", id,
    by: pay.me });
  const signOff = (id: string): void => {
    pay.act({ type: "pay-acct-decide", id, verdict: "sign-off", by: pay.me,
      on: pay.today });
    toast.show(say("sup.signed"), () => undo(id));
  };
  const declineWith = (id: string, reason: string): void => {
    pay.act({ type: "pay-acct-decide", id, verdict: "decline", by: pay.me,
      on: pay.today, reason });
    toast.show(say("sup.declined"), () => undo(id));
  };
  const saveEdit = (): void => {
    if (f.name.trim() === "" || (f.trn !== "" && !/^\d{15}$/.test(f.trn))) {
      return setErr(say("sup.errName"));
    }
    setErr("");
    pay.act({ type: "pay-supplier-edit", id: sup.id, fields: f,
      by: pay.me });
    setEdit(false);
    toast.show(say("sup.saved"));
  };
  return (
    <Page title={pay.lang === "ar" && sup.nameAr !== "" ? sup.nameAr
      : sup.name}>
      <Tabs at="suppliers" say={say} />
      {crumb(pay, "sup.back", ["suppliers"])}
      {!edit && (
        <ul className={s.where}>
          <li><strong>{say("sup.trn")}</strong>
            {sup.trn === "" ? say("sup.noTrn") : fmtTrn(sup.trn)}</li>
          <li><strong>{say("sup.address")}</strong>
            {sup.address === "" ? "-" : sup.address}</li>
          <li><strong>{say("sup.addedBy")}</strong>
            {pay.who(sup.by)}, {pay.day(sup.on)}</li>
        </ul>)}
      {work && !edit && <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setEdit(true)}>{say("sup.edit")}</button></div>}
      {edit && (
        <form className={s.form} onSubmit={(e) => { e.preventDefault();
          saveEdit(); }}>
          <label className={s.field}>{say("sup.name")}
            <input value={f.name} onChange={(e) =>
              setF({ ...f, name: e.target.value })} /></label>
          <label className={s.field}>{say("sup.nameAr")}
            <input value={f.nameAr} dir="rtl" onChange={(e) =>
              setF({ ...f, nameAr: e.target.value })} /></label>
          <label className={s.field}>{say("sup.trn")}
            <input value={fmtTrn(f.trn)} inputMode="numeric" onChange={(e) =>
              setF({ ...f, trn: e.target.value.replace(/\s+/g, "") })} />
          </label>
          <label className={s.field}>{say("sup.address")}
            <input value={f.address} onChange={(e) =>
              setF({ ...f, address: e.target.value })} /></label>
          <p className={s.muted}>{say("sup.editNote")}</p>
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.primary}`}>
              {say("sup.save")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setEdit(false)}>{say("cancel")}</button>
          </div>
        </form>)}
      <h2 className={s.h2}>{say("sup.acctTitle")}</h2>
      <p>{now === null ? say("sup.noAcct") : `${now.bankName}, ${
        maskIbanTail(now.iban)}`}</p>
      <p className={s.muted}>{say("sup.acctRule")}</p>
      {wait !== undefined && (
        <div className={s.note}>
          <p>{say("sup.waitingNote", { name: pay.who(wait.by) })}</p>
          <p className={s.muted}>{wait.acct.bankName}, {
            maskIbanTail(wait.acct.iban)}. {wait.reason}</p>
          {work && wait.by !== pay.me && (
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => signOff(wait.id)}>
                {say("act.signOff")}</button>
              <DeclineControl label={say("act.decline")}
                className={`${b.btn} ${b.quiet}`}
                title={say("sup.declineTitle")}
                submitLabel={say("sup.declineSubmit")}
                onDecline={(reason) => declineWith(wait.id, reason)} />
            </div>)}
          {wait.by === pay.me && <p className={s.muted}>
            {say("sup.notYours")}</p>}
        </div>)}
      {work && wait === undefined && (
        <form className={s.form} onSubmit={(e) => { e.preventDefault();
          requestChange(); }}>
          <h2 className={s.h2}>{say("sup.changeTitle")}</h2>
          <label className={s.field}>{say("sup.iban")}
            <input value={iban} dir="ltr" onChange={(e) =>
              setIban(e.target.value)} /></label>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setIban(sampleIban(41 + history.length))}>
              {say("sup.sampleIban")}</button>
          </div>
          <label className={s.field}>{say("sup.instName")}
            <input value={inst} onChange={(e) => setInst(e.target.value)} />
          </label>
          <label className={s.field}>{say("sup.why")}
            <input value={why} onChange={(e) => setWhy(e.target.value)} />
          </label>
          {err !== "" && <p className={s.error} role="alert">{err}</p>}
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.secondary}`}>
              {say("sup.changeSend")}</button></div>
        </form>)}
      {err !== "" && edit && <p className={s.error} role="alert">{err}</p>}
      <h2 className={s.h2}>{say("sup.history")}</h2>
      {history.length === 0 && <p className={s.muted}>{say("sup.noHistory")}
      </p>}
      <ul className={s.rows}>
        {history.map((c) => (
          <li key={c.id} className={s.row}>
            <div className={s.rowMain}>
              <span>{c.acct.bankName}, {maskIbanTail(c.acct.iban)}</span>
              <span className={s.muted}>{say("sup.askedBy", { name:
                pay.who(c.by), day: pay.day(c.on) })}</span>
              {c.decidedBy !== null && <span className={s.muted}>
                {say(c.state === "signed-off" ? "sup.decidedYes"
                  : "sup.decidedNo", { name: pay.who(c.decidedBy),
                  day: pay.day(c.decidedOn) })}</span>}
              {c.declineReason !== "" && <DeclineReason
                reason={c.declineReason} />}
            </div>
            <Status state={c.state} word={say(c.state === "waiting"
              ? "st.waiting" : c.state === "signed-off" ? "st.signedOff"
                : "st.declined")} />
          </li>))}
      </ul>
      <h2 className={s.h2}>{say("sup.bills")}</h2>
      {bills.length === 0 && <p className={s.muted}>{say("sup.noBills")}</p>}
      <ul className={s.rows}>
        {bills.map((x) => (
          <li key={x.id} className={s.row}>
            <div className={s.rowMain}>
              <a href={hrefOf("payables", "bills", x.id)}>
                <strong>{x.number}</strong></a>
              <span className={s.muted}>{pay.day(x.issueDate)}</span>
            </div>
            <div className={s.rowSide}><Status state={x.state}
              word={say(`bs.${x.state}`)} /><Amt n={billTotal(x)} /></div>
          </li>))}
      </ul>
    </Page>
  );
}
