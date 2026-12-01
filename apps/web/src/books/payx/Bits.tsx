import { fils, type PayxConversion } from "@payroll/engine";
import { useCallback, useState, type ReactNode } from "react";
import b from "../../ui/button.module.css";
import { Explainable } from "../../components/explain/Explain";
import type { Explanation } from "../../components/explain/types";
import { useDemo } from "../../demo/state";
import { useToast } from "../../ui/Toast";
import { Money } from "../../ui/Money";
import { Card } from "../../ui/kit";
import { amountsHidden } from "../../ui/mask";
import { useBooks } from "../api";
import type { BooksStep } from "../types";
import { foreignText } from "./fmt";
import { whyNotPayx } from "./rules";
import { useSay, whyWord, type Say } from "./words";
import s from "../../ledger/ledger.module.css";

/** A foreign amount on screen: masked like <Money/> while amounts are
 * hidden (and for the IT manager). */
export function Foreign(p: { minor: bigint; cur: string }) {
  const { state } = useDemo();
  const hidden = amountsHidden(state);
  return (
    <span dir="ltr" className="tabular">
      {hidden ? `${p.cur} ••••••` : foreignText(p.minor, p.cur)}
    </span>
  );
}

/** A figure that opens its explain drawer. */
export function Fig(p: { v: bigint; why?: Explanation | undefined;
  size?: "sm" | "md" }) {
  const m = <Money value={fils(p.v)} size={p.size ?? "md"} tween={false} />;
  return p.why === undefined ? m
    : <Explainable explanation={p.why}>{m}</Explainable>;
}

export const Pill = (p: { children: ReactNode }) =>
  <span className={s.mono}>{p.children}</span>;

/** The alert line that says why a step was refused. */
export function Alert(p: { code: string | null; say: Say }) {
  return p.code === null ? null
    : <p className={s.alert} role="alert">{p.say(whyWord(p.code))}</p>;
}

/**
 * Adds a step if the rules allow it, else says why. Returns the reason
 * (null when the step was added) so a form can keep its text.
 */
export function useSend(): (step: BooksStep) => string | null {
  const books = useBooks();
  const say = useSay();
  const toast = useToast();
  const { log, api } = books;
  return useCallback((step) => {
    const why = whyNotPayx(log, { ...step, by: api.me, on: api.today } as
      never);
    if (why !== null) {
      toast.show(say(whyWord(why)));
      return why;
    }
    books.add(step);
    return null;
  }, [books, log, api.me, api.today, say, toast]);
}

/** The conversion working as a small table: foreign x rate = AED. */
export function Working(p: { conv: PayxConversion; cur: string;
  vat: bigint; names: readonly string[]; say: Say; rate: string }) {
  const { conv, say } = p;
  return (
    <Card as="section" variant="flat" pad="md"
      ariaLabel={say("work.title")}>
      <div role="region" tabIndex={0} aria-label={say("work.title")}>
        <table className={s.table}>
          <thead>
            <tr>
              <th scope="col">{say("work.line")}</th>
              <th scope="col">{say("work.foreign")}</th>
              <th scope="col">{say("work.rate")}</th>
              <th scope="col">{say("work.aed")}</th>
            </tr>
          </thead>
          <tbody>
            {conv.lines.map((l, i) => (
              <tr key={l.id}>
                <th scope="row">{p.names[i] ?? i + 1}</th>
                <td><Foreign minor={l.foreign} cur={p.cur} /></td>
                <td dir="ltr" className="tabular">{p.rate}</td>
                <td><Money value={fils(l.aed)} size="sm" tween={false} /></td>
              </tr>))}
            <tr>
              <th scope="row">{say("work.vat")}</th>
              <td />
              <td />
              <td><Money value={fils(p.vat)} size="sm" tween={false} /></td>
            </tr>
            <tr>
              <th scope="row">{say("work.total")}</th>
              <td><Foreign minor={conv.foreignTotal} cur={p.cur} /></td>
              <td />
              <td><Money value={fils(conv.aedTotal + p.vat)} size="sm"
                tween={false} /></td>
            </tr>
          </tbody>
        </table>
        <p className={s.note}>{conv.difference === 0n ? say("work.exact")
          : say("work.tie", { line: p.names[conv.lines.findIndex((l) =>
            l.id === conv.adjustedId)] ?? "" })}</p>
      </div>
    </Card>
  );
}

/** Sign off or decline a step a second person made. */
export function DecideBar(p: { id: string; by: string;
  kind: "payx-fx-decide" | "payx-credit-decide" }) {
  const { api } = useBooks();
  const say = useSay();
  const send = useSend();
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState<string | null>(null);
  if (p.by === api.me) {
    return <p className={s.note}>{say("waitsOther")}</p>;
  }
  const act = (verdict: "sign" | "decline"): void => setTried(send({
    kind: p.kind, id: p.id, verdict, reason }));
  return (
    <div className={s.acts}>
      <div className={s.field}>
        <label htmlFor={`dr-${p.id}`}>{say("decide.reason")}</label>
        <input id={`dr-${p.id}`} className={s.input} value={reason}
          onChange={(e) => setReason(e.target.value)} />
      </div>
      <button type="button" className={`${b.btn} ${b.primary}`}
        disabled={!api.canAct} onClick={() => act("sign")}>
        {say("decide.sign")}</button>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        disabled={!api.canAct} onClick={() => act("decline")}>
        {say("decide.decline")}</button>
      <Alert code={tried} say={say} />
    </div>
  );
}
