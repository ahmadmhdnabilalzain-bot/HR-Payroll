import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { Amt, Back, Err, Page, Tabs } from "./Bits";
import { mayWork } from "./access";
import type { CustomerFields } from "./model";
import { whyNotCustomer } from "./rules";
import type { Sales } from "./useSales";
import { fmtTrn, tryInt } from "./util";
import type { WordKey } from "./words";
import { customerOf, openOf } from "./world";
import s from "./sales.module.css";

/** `#/sales/customers`: every customer, what each owes. */
export function CustomerList(p: { sal: Sales }) {
  const { sal } = p;
  const { say, w } = sal;
  return (
    <Page title={say("cus.title")}>
      <Tabs at="customers" say={say} />
      <p className={s.muted}>{say("cus.intro")}</p>
      {mayWork(sal.seat) && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("sales", "customers", "new")}>{say("cus.add")}</a>
      </div>}
      <Card as="section" pad="none" container ariaLabel={say("cus.title")}>
        <ul className={s.rows}>
          {w.customers.map((c) => {
            const open = openOf(w, c.id);
            return (
              <li key={c.id} className={s.row}>
                <div className={s.rowMain}>
                  <a href={hrefOf("sales", "customers", c.id)}>
                    <strong>{c.name}</strong></a>
                  <span className={s.muted}>{say("cus.terms", { n: c.terms })}
                  </span>
                  <dl className={s.fact}>
                    <dd className={s.muted}>{c.trn === "" ? say("cus.noTrn")
                      : say("cus.trnShown", { trn: fmtTrn(c.trn) })}</dd>
                  </dl>
                </div>
                <div className={s.rowSide}>
                  <span className={s.muted}>{say("cus.openCount",
                    { n: open.length })}</span>
                  <Amt n={open.reduce((a, i) => a + i.owed, 0)} />
                </div>
              </li>);
          })}
        </ul>
      </Card>
    </Page>
  );
}

const WHY: Record<string, WordKey> = { name: "cus.errName",
  trn: "cus.errTrn", "trn-taken": "cus.errTrnTaken",
  terms: "cus.errTerms" };

/** `#/sales/customers/new` and `.../<id>/edit`. */
export function CustomerForm(p: { sal: Sales; id: string }) {
  const { sal } = p;
  const { say, w } = sal;
  const toast = useToast();
  const base = p.id === "" ? undefined : customerOf(w, p.id);
  const [f, setF] = useState({ name: base?.name ?? "",
    nameAr: base?.nameAr ?? "", trn: base?.trn ?? "",
    terms: String(base?.terms ?? 30), contact: base?.contact ?? "" });
  const [err, setErr] = useState("");
  if (p.id !== "" && base === undefined) {
    return <Page title={say("cus.title")}><Tabs at="customers" say={say} />
      <p className={s.muted}>{say("cus.gone")}</p></Page>;
  }
  if (!mayWork(sal.seat)) {
    return <Page title={say("cus.title")}><p className={s.muted}>
      {say("na.body")}</p></Page>;
  }
  const save = (): void => {
    const terms = tryInt(f.terms);
    const fields: CustomerFields = { name: f.name, nameAr: f.nameAr,
      trn: f.trn, terms: terms ?? -1, contact: f.contact };
    const why = whyNotCustomer(w, fields, p.id);
    if (why !== null) { setErr(say(WHY[why]!)); return; }
    if (p.id === "") {
      const id = `cust-${sal.state.sales.next.customer}`;
      sal.act({ type: "sal-customer-add", fields, by: sal.me,
        on: sal.today });
      toast.show(say("cus.added"));
      navigate("sales", "customers", id);
    } else {
      sal.act({ type: "sal-customer-edit", id: p.id, fields, by: sal.me });
      toast.show(say("cus.saved"));
      navigate("sales", "customers", p.id);
    }
  };
  const field = (k: keyof typeof f, label: WordKey, ltr = false) => (
    <label className={s.field}>{say(label)}
      <input value={f[k]} dir={ltr ? "ltr" : undefined}
        onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>);
  return (
    <Page title={say(p.id === "" ? "cus.addTitle" : "cus.editTitle")}>
      <Tabs at="customers" say={say} />
      <Back say={say} k="form.back" rest={["customers"]} />
      <form className={s.form} onSubmit={(e) => { e.preventDefault();
        save(); }}>
        {field("name", "cus.name")}
        {field("nameAr", "cus.nameAr")}
        <div className={s.grid2}>
          {field("trn", "cus.trn", true)}
          {field("terms", "cus.termsLabel", true)}
        </div>
        <p className={s.muted}>{say("cus.trnNote")}</p>
        {field("contact", "cus.contact")}
        <Err text={err} />
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("form.save")}</button>
          <a className={`${b.btn} ${b.quiet}`} href={hrefOf("sales",
            "customers")}>{say("cancel")}</a>
        </div>
      </form>
    </Page>
  );
}
