import { PageHead } from "../../ui/templates";
import tpl from "../../ui/templates/templates.module.css";
import { useState } from "react";
import { XML_LIMITS } from "@payroll/engine";
import { hrefOf } from "../../demo/route";
import { amountsHidden } from "../../ui/mask";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit";
import { useToast } from "../../ui/Toast";
import { usePay } from "../../payables/usePay";
import { useBooks } from "../api";
import type { BooksDraftEvent } from "../types";
import { EinBlock, EinPanel, ReadView, CheckView } from "./Result";
import { planImport, readFile, type ReadResult } from "./read";
import { whyNotEinvoice } from "./rules";
import { DEMO_FILE, DEMO_FILE_NEW, DEMO_NAME, DEMO_NAME_NEW }
  from "./samples";
import { hasWord, useSay, type WordKey } from "./words";
import c from "./einvoice-page.module.css";

/** `#/books/import`: a structured invoice file read into a draft bill. */
export function EinvoicePage(_p: { rest: string[] }) {
  const say = useSay();
  const pay = usePay();
  const { api, log, add } = useBooks();
  const toast = useToast();
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [res, setRes] = useState<ReadResult | null>(null);
  const [apply, setApply] = useState(false);
  const [newSup, setNewSup] = useState(true);
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const hidden = amountsHidden(pay.state);
  const load = (t: string, n: string): void => {
    const file = n.trim() === "" ? say("pasted.name") : n.trim();
    setText(t);
    setName(file);
    setMsg("");
    setDone(null);
    setRes(readFile(t, file, pay.w.suppliers));
  };
  const pick = async (f: File | undefined): Promise<void> => {
    if (f === undefined) return;
    if (f.size > XML_LIMITS.bytes) {
      setName(f.name);
      setText("");
      setRes({ ok: false, code: "TOO_LARGE", detail: "" });
      return;
    }
    load(await f.text(), f.name);
  };
  const reset = (): void => {
    setText("");
    setName("");
    setRes(null);
    setMsg("");
    setDone(null);
  };
  const r = res !== null && res.ok ? res.value : null;
  const plan = r === null ? null : planImport(r, { apply,
    newSupplier: newSup }, pay.state, pay.me, pay.today);
  const addDraft = (): void => {
    if (r === null || plan === null || !plan.ok) return;
    const step = { kind: "einvoice-import" as const, fileName: r.fileName,
      supplierId: plan.supplierId, billId: plan.billId,
      findings: plan.count, digest: r.digest };
    const why = whyNotEinvoice(log, { ...step, by: api.me,
      on: api.today } as BooksDraftEvent);
    const k = `why.${why}`;
    if (why !== null) {
      setMsg(hasWord(k) ? say(k as WordKey) : why);
      return;
    }
    plan.actions.forEach((a) => pay.act(a));
    add(step);
    setDone(plan.billId);
    toast.show(say("added"));
  };
  const refusal = res !== null && !res.ok ? res : null;
  return (
    <div className={tpl.page}>
      <PageHead title={say("title")} />
      <p className={c.muted}>{say("lede")}</p>
      <p className={c.muted}>{say("limits")}</p>
      <EinPanel>
        <div className={c.form}>
          <label className={c.field}>{say("file.label")}
            <input type="file" accept=".xml,text/xml,application/xml"
              onChange={(e) => { void pick(e.target.files?.[0]);
                e.target.value = ""; }} /></label>
          {hidden ? <p className={c.honest}>{say("hidden.note")}</p> : (
            <label className={c.field}>{say("paste.label")}
              <textarea value={text} dir="ltr" rows={6}
                onChange={(e) => setText(e.target.value)} /></label>)}
          {text !== "" && <p className={c.muted}>{say("loaded",
            { name, size: text.length })}</p>}
          <label className={c.field}>{say("name.label")}
            <input value={name} dir="ltr"
              onChange={(e) => setName(e.target.value)} /></label>
          <div className={c.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => load(text, name)}>{say("read")}</button>
            {res !== null && <button type="button"
              className={`${b.btn} ${b.quiet}`} onClick={reset}>
              {say("clear")}</button>}
          </div>
        </div>
      </EinPanel>
      <EinBlock title={say("demo.title")}>
        <p className={c.muted}>{say("demo.note")}</p>
        <div className={c.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => load(DEMO_FILE, DEMO_NAME)}>
            {say("demo.known")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => load(DEMO_FILE_NEW, DEMO_NAME_NEW)}>
            {say("demo.new")}</button>
        </div>
      </EinBlock>
      {refusal !== null && (
        <div role="alert" className={c.live}>
          <EinBlock title={say("refuse.title")}>
            <p>{say(`refuse.${refusal.code}` as WordKey, {
              cur: refusal.detail,
              field: hasWord(`field.${refusal.detail}`)
                ? say(`field.${refusal.detail}` as WordKey) : "" })}</p>
            {refusal.code === "FOREIGN_CURRENCY" && (
              <p><a href={hrefOf("books", "payables")}>
                {say("refuse.link")}</a></p>)}
          </EinBlock>
        </div>)}
      {r !== null && plan !== null && (
        <>
          {done === null && <ReadView r={r} pay={pay} say={say}
            newSup={newSup} setNewSup={setNewSup} />}
          {done === null && <CheckView r={r} plan={plan} pay={pay}
            say={say} apply={apply} setApply={setApply} />}
          {done === null ? (
            <EinPanel>
              {!pay.allowed && <p className={c.error} role="alert">
                {say("add.noaccess")}</p>}
              {pay.allowed && !plan.ok && <p className={c.error}
                role="alert">{say("add.failed")}</p>}
              {msg !== "" && <p className={c.error} role="alert">{msg}</p>}
              <p className={c.muted}>{say("add.note")}</p>
              <div className={c.actions}>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  disabled={!pay.allowed || !plan.ok}
                  onClick={addDraft}>{say("add")}</button>
              </div>
            </EinPanel>
          ) : (
            <div role="status" className={c.live}>
              <Card as="section" pad="md" container>
                <div className={c.body}>
                  <p>{say("added")}</p>
                  <p><a href={hrefOf("payables", "bills", done)}>
                    {say("added.open")}</a></p>
                </div>
              </Card>
            </div>)}
        </>)}
    </div>
  );
}
