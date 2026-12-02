import { PageHead } from "../ui/templates";
import { checkSwift } from "@payroll/engine";
import { useState } from "react";
import { useToast } from "../ui/Toast";
import { Avatar, Card, SectionHeader, StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit/tone";
import { bankRow, bankSummary, type BankRow } from "./bank";
import type { Hist } from "./useHist";
import b from "../ui/button.module.css";
import s from "./payhist.module.css";

function rowsOf(o: Hist): BankRow[] {
  return o.company.employees.map((e) => bankRow(o.state.payHist, e.id,
    o.data.people.person(e.id)?.ibanMasked ?? null, e.routingCode));
}

/** The check as a status chip: its word and icon, never colour alone. */
const TONE: Record<BankRow["state"], KitTone> = { none: "neutral",
  ok: "positive", bad: "critical" };

function Check(p: { o: Hist; r: BankRow }) {
  const { o, r } = p;
  const word = r.state === "none" ? o.say("bank.none")
    : r.state === "ok" ? o.say("bank.ok") : o.say("bank.bad");
  return <StatusChip tone={TONE[r.state]}>{word}</StatusChip>;
}

/** `#/payhist/banks`: every bank record with its SWIFT code check. */
export function BanksPage(p: { o: Hist }) {
  const { o } = p;
  const rows = rowsOf(o);
  return (
    <div className={s.wrap}>
      <PageHead title={o.say("bank.title")} />
      <Card pad="md" informational>
        <div className={s.stack}>
          <p className={s.honest}>{o.say("bank.honest")}</p>
          <p role="status" className={s.muted}>
            {o.say("bank.sum", bankSummary(rows))}</p>
        </div>
      </Card>
      <Card pad="none" container>
        <div className={s.scroll}>
          <table className={s.table}>
            <thead><tr>
              {["person", "iban", "swift", "check"].map((k) =>
                <th key={k} scope="col">{o.say(`col.${k}`)}</th>)}
            </tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.employeeId}>
                  <td><span className={s.person}>
                    <Avatar id={r.employeeId} name={o.name(r.employeeId)}
                      size={24} />
                    <a href={`#/payhist/banks/${r.employeeId}`}>
                    {o.name(r.employeeId)}</a></span></td>
                  <td dir="ltr">{r.ending ?? o.say("bank.noIban")}</td>
                  <td dir="ltr">{r.swift === "" ? o.say("bank.none")
                    : r.swift}</td>
                  <td><Check o={o} r={r} /></td>
                </tr>))}
            </tbody>
          </table>
        </div>
      </Card>
      <p><a href="#/payhist">{o.say("imp.title")}</a></p>
    </div>
  );
}

function Edit(p: { o: Hist; r: BankRow; masked: string | null }) {
  const { o, r } = p;
  const toast = useToast();
  const [code, setCode] = useState(r.swift);
  const [why, setWhy] = useState<string[]>([]);
  const save = (): void => {
    const c = checkSwift(code, p.masked);
    setWhy(c.problems);
    if (c.problems.length > 0) return;
    o.act({ type: "ph-swift", employeeId: r.employeeId, code: c.code,
      by: o.me, on: o.stamp() });
    toast.show(o.say("toast.swift"));
  };
  return (
    <div className={s.form}>
      <label className={s.field}>{o.say("bank.edit")}
        <input value={code} maxLength={14} dir="ltr" autoComplete="off"
          spellCheck={false} autoCapitalize="characters"
          aria-invalid={why.length > 0}
          onChange={(e) => { setCode(e.target.value); setWhy([]); }} />
      </label>
      {why.length > 0 && (
        <ul className={s.problems} role="alert">
          {why.map((w) => <li key={w}>{o.say(`sw.${w}`)}</li>)}
        </ul>)}
      <p className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={save}>{o.say("bank.save")}</button>
        {r.swift !== "" && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => {
              o.act({ type: "ph-swift", employeeId: r.employeeId,
                code: "", by: o.me, on: o.stamp() });
              setCode("");
              toast.show(o.say("toast.cleared"));
            }}>{o.say("bank.clear")}</button>)}
      </p>
    </div>
  );
}

/** `#/payhist/banks/<id>`: one bank record, its SWIFT code, changes. */
export function BankRecordPage(p: { o: Hist; id: string }) {
  const { o } = p;
  const e = o.company.employees.find((x) => x.id === p.id);
  if (e === undefined) {
    return (
      <div className={s.wrap}>
        <PageHead title={o.say("bank.notFound")} />
        <p><a href="#/payhist/banks">{o.say("bank.back")}</a></p>
      </div>
    );
  }
  const masked = o.data.people.person(e.id)?.ibanMasked ?? null;
  const r = bankRow(o.state.payHist, e.id, masked, e.routingCode);
  const log = o.state.payHist.swift.filter((x) => x.employeeId === e.id)
    .reverse();
  const kv: [string, string][] = [
    [o.say("bank.iban"), r.ending ?? o.say("bank.noIban")],
    [o.say("bank.country"), r.country ?? ""],
    [o.say("bank.routing"), r.routing],
    [o.say("bank.swift"), r.swift === "" ? o.say("bank.none") : r.swift],
  ];
  return (
    <div className={s.wrap}>
      <PageHead title={o.say("bank.record", { name: o.name(e.id) })} />
      <Card pad="md" informational>
        <dl className={s.where}>
          {kv.map(([k, v]) => <div key={k}><dt>{k}</dt>
            <dd dir="ltr">{v}</dd></div>)}
        </dl>
        <p className={s.actions}><Check o={o} r={r} />
          {r.problems.map((w) => <span key={w}>{o.say(`sw.${w}`)}</span>)}
        </p>
      </Card>
      {o.hr ? <Card pad="md" container>
        <Edit key={r.swift} o={o} r={r} masked={masked} /></Card>
        : <p className={s.muted}>{o.say("bank.hrOnly")}</p>}
      {log.length > 0 && (
        <Card as="section" labelledBy="ph-bank-history" pad="md" informational>
          <SectionHeader level={2} id="ph-bank-history"
            title={o.say("bank.history")} />
          <ul className={s.where}>
            {log.map((x, i) => <li key={i}>{x.code === ""
              ? o.say("bank.cleared", { who: o.name(x.by),
                date: o.day(x.on) })
              : o.say("bank.change", { code: x.code, who: o.name(x.by),
                date: o.day(x.on) })}</li>)}
          </ul>
        </Card>)}
      <p className={s.actions}>
        <a href="#/payhist/banks">{o.say("bank.back")}</a>
        <a href={`#/people/${e.id}`}>{o.name(e.id)}</a>
      </p>
    </div>
  );
}
