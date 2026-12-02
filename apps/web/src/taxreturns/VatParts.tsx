import { fils } from "@payroll/engine";
import { useState, type ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { AmountInput, tryAmt } from "../leaveadv/bits";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip, type KitTone } from "../ui/kit";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { docLabel } from "./explain-vat";
import { PORTAL_BOXES, type PortalBox } from "./model";
import tp from "./tax-pages.module.css";
import type { Tax } from "./useTax";
import type { VatView } from "./vat";

/** A status word in its kit tone (icon and word; the tone only helps). */
const TONE: Record<string, KitTone> = {
  computed: "info", total: "accent", entered: "positive", full: "positive",
  "signed-off": "positive", booked: "positive", paid: "positive",
  ready: "positive", waiting: "attention", incomplete: "attention",
  "not-ready": "attention", blocked: "critical", declined: "critical",
  working: "info", prepared: "info", reviewed: "info",
};

/** A status pill, as a kit StatusChip (the word is the status). */
export function Chip(p: { state: string; children: ReactNode }) {
  return <StatusChip tone={TONE[p.state] ?? "neutral"}>{p.children}
  </StatusChip>;
}

/**
 * The parts of the VAT page a person decides or types: the input tax
 * each purchase claims (the product never decides it) and boxes 2, 6
 * and 7, entered from the authority's portal (never worked out here).
 * Both lock once the preparer sends the return for review.
 */
export function Claims(p: { t: Tax; v: VatView; edit: boolean }) {
  const { t, v } = p;
  const { say } = t;
  const toast = useToast();
  const buys = v.docs.filter((d) => d.direction === "purchase");
  return (
    <Card container as="section" labelledBy="vat-claims" pad="md"
        className={tp.full}>
      <SectionHeader id="vat-claims" title={say("claims.title")} />
      <p className={tp.lede}>{say("claims.lede")}</p>
      {buys.length === 0 ? <p className={tp.note}>{say("claims.none")}</p>
        : <ul className={tp.rows}>{buys.map((d) => {
          const canClaim = d.treatment === "standard";
          return (
            <li key={d.id} className={tp.row}>
              <div className={tp.rowMain}>
                <a href={hrefOf("payables", "bills", d.ref)}>
                  {docLabel(d, say)}</a>
                <span className={tp.muted}>{t.day(d.date)}{", "}
                  {say(`tr.${d.treatment}`)}</span>
              </div>
              <div className={tp.rowSide}>
                <Money value={fils(BigInt(d.net))} size="sm" tween={false} />
                <span className={tp.muted}>{say("col.vat")}{" "}
                  <Money value={fils(BigInt(d.vat))} size="sm"
                    tween={false} /></span>
              </div>
              <div className={tp.rowActions}>
                <Chip state={d.claim ?? "waiting"}>{say(canClaim
                  ? `claim.${d.claim ?? "undecided"}`
                  : "claim.notApplicable")}</Chip>
                {p.edit && canClaim && (["full", "none"] as const).map((c) =>
                  <button key={c} type="button" aria-pressed={d.claim === c}
                    className={`${b.btn} ${d.claim === c ? b.primary
                      : b.secondary}`} onClick={() => {
                      t.act({ type: "tax-claim", docId: d.id, claim: c });
                      toast.show(say(`toast.claim.${c}`));
                    }}>{say(`act.claim.${c}`)}</button>)}
              </div>
            </li>);
        })}</ul>}
    </Card>
  );
}

function EnterBox(p: { t: Tax; box: PortalBox; done: () => void }) {
  const { t, box } = p;
  const { say } = t;
  const [amount, setAmount] = useState("");
  const [vat, setVat] = useState("");
  const a = tryAmt(amount);
  const x = tryAmt(vat);
  return (
    <div className={tp.stack}>
      <AmountInput label={say("portal.amount", { n: box })} value={amount}
        onChange={setAmount} />
      <AmountInput label={say("portal.vat", { n: box })} value={vat}
        onChange={setVat} />
      <button type="button" className={`${b.btn} ${b.primary}`}
        disabled={a === null || x === null} onClick={() => {
          if (a === null || x === null) return;
          t.act({ type: "tax-portal", box, entry: { kind: "entered",
            amount: a, vat: x } });
          p.done();
        }}>{say("act.portal.save")}</button>
    </div>
  );
}

function PortalRow(p: { t: Tax; v: VatView; box: PortalBox;
  edit: boolean }) {
  const { t, v, box } = p;
  const { say } = t;
  const toast = useToast();
  const [typing, setTyping] = useState(false);
  const e = v.portal[box];
  return (
    <li className={tp.row}>
      <div className={tp.rowMain}>
        <strong>{say("box.title", { n: box, label: say(`box.${box}`) })}
        </strong>
        <span className={tp.muted}>{e.kind === "not-entered"
          ? say("portal.wait") : say("ex.portalBy", { name: t.who(e.by),
            date: t.day(e.on) })}</span>
      </div>
      <div className={tp.rowSide}>
        <Chip state={e.kind}>{say(`st.${e.kind}`)}</Chip>
        {e.kind === "entered" && <Money value={fils(BigInt(e.vat))}
          size="sm" tween={false} />}
      </div>
      {p.edit && (
        <div className={tp.rowActions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            aria-pressed={e.kind === "none"} onClick={() => {
              t.act({ type: "tax-portal", box, entry: { kind: "none" } });
              toast.show(say("toast.portal"));
            }}>{say("act.portal.none")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            aria-expanded={typing} onClick={() => setTyping(!typing)}>
            {say("act.portal.enter")}</button>
          {e.kind !== "not-entered" && (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => t.act({ type: "tax-portal", box,
                entry: { kind: "not-entered" } })}>
              {say("act.portal.clear")}</button>)}
          {typing && <EnterBox t={t} box={box} done={() => {
            setTyping(false);
            toast.show(say("toast.portal"));
          }} />}
        </div>)}
    </li>
  );
}

export function Portal(p: { t: Tax; v: VatView; edit: boolean }) {
  const { say } = p.t;
  return (
    <Card container as="section" labelledBy="vat-portal" pad="md"
        className={tp.full}>
      <SectionHeader id="vat-portal" title={say("portal.title")} />
      <p className={tp.lede}>{say("portal.lede")}</p>
      <ul className={tp.rows}>
        {PORTAL_BOXES.map((x) => <PortalRow key={x} t={p.t} v={p.v} box={x}
          edit={p.edit} />)}
      </ul>
    </Card>
  );
}
