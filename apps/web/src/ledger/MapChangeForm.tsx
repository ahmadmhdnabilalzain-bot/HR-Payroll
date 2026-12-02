import { resolveExpenseMap, type ExpenseMapEntry } from "@payroll/engine";
import { useState } from "react";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { WhyLine, useAcct } from "./bits";
import { currentOverrides, realChanges, TAX_CODES } from "./mapLog";
import type { MapEnv } from "./mapEnv";
import { FALLBACK, formChanges, formOf, MAP_ACCOUNTS, type MapForm }
  from "./mapForm";
import { whyNot } from "./state";
import { useSay } from "./words";
import type { WordKey } from "./words";
import m from "./matrix-pages.module.css";
import s from "./ledger.module.css";

/** The entry as it stands: the fallback has the code of no category. */
export function entryNow(env: MapEnv, code: string): ExpenseMapEntry {
  return resolveExpenseMap(code === FALLBACK ? "?" : code, env.today,
    currentOverrides(env.s.ledgerLog));
}

/**
 * One category's change form: the account, the VAT code, whether a
 * receipt is required and the route, with the reason the change is
 * wanted. It sends a request; nothing applies until a second person
 * signs it off. A mileage or per diem category keeps its fixed VAT and
 * receipt (the claim contract fixes them).
 */
export function MapChangeForm(p: { code: string; name: string;
  env: MapEnv; onClose: () => void }) {
  const { code, env } = p;
  const say = useSay();
  const acct = useAcct();
  const toast = useToast();
  const now = entryNow(env, code);
  const [f, setF] = useState<MapForm>(formOf(now));
  const [reason, setReason] = useState("");
  const fallback = code === FALLBACK;
  const rated = now.kind !== "receipt";
  const changes = realChanges(env.s.ledgerLog,
    formChanges(code, f, now));
  const why = whyNot(env.s.ledgerLog, { kind: "map-ask", changes, reason,
    by: env.me, on: env.today });
  const set = <K extends keyof MapForm>(k: K, v: MapForm[K]) =>
    setF((x) => ({ ...x, [k]: v }));
  return (
    <Card pad="md">
    <form className={m.body} aria-label={say("em.form",
        { category: p.name })} onSubmit={(e) => {
        e.preventDefault();
        if (why !== null) return;
        env.log({ kind: "map-ask", changes, reason: reason.trim() });
        toast.show(say("em.sent", { name: say("em.waiting.for") }));
        p.onClose();
      }}>
        <SectionHeader level={2} title={say("em.form",
          { category: p.name })} />
        <div className={s.field}>
          <label htmlFor="em-account">{say("em.f.account")}</label>
          <select id="em-account" className={s.select} value={f.account}
            onChange={(e) => set("account", e.target.value)}>
            {MAP_ACCOUNTS.map((a) => (
              <option key={a.code} value={a.code}>{acct(a.code)}</option>))}
          </select>
        </div>
        {!fallback && !rated && (
          <>
            <div className={s.field}>
              <label htmlFor="em-vat">{say("em.f.vat")}</label>
              <select id="em-vat" className={s.select} value={f.vat}
                onChange={(e) => set("vat", e.target.value)}>
                {TAX_CODES.map((c) => (
                  <option key={c} value={c}>{say(`em.vat.${c}` as
                    WordKey)}</option>))}
              </select>
            </div>
            <div className={s.field}>
              <label htmlFor="em-receipt">
                <input id="em-receipt" type="checkbox" checked={f.receipt}
                  onChange={(e) => set("receipt", e.target.checked)} />
                {" "}{say("em.f.receipt")}</label>
            </div>
          </>
        )}
        {!fallback && (
          <div className={s.field}>
            <label htmlFor="em-route">{say("em.f.route")}</label>
            <select id="em-route" className={s.select} value={f.route}
              onChange={(e) => set("route", e.target.value)}>
              {["claim", "ap-first"].map((r) => (
                <option key={r} value={r}>{say(`em.route.${r}` as
                  WordKey)}</option>))}
            </select>
          </div>
        )}
        <div className={s.field}>
          <label htmlFor="em-reason">{say("em.f.reason")}</label>
          <textarea id="em-reason" className={s.area} value={reason}
            onChange={(e) => setReason(e.target.value)} />
        </div>
        <WhyLine why={reason === "" ? null : why} say={say} />
        <div className={s.acts}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={why !== null}>{say("em.send")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={p.onClose}>{say("em.cancel")}</button>
        </div>
      </form>
    </Card>
  );
}
