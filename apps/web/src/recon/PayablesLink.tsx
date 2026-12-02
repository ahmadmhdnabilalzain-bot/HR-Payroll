import { fils } from "@payroll/engine";
import { useMemo, useState } from "react";
import type { ReconPeriod } from "../demo/data/recon-types";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { dayMonth } from "../pay/derive";
import { world } from "../payables/world";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { mayPrepare, useRecon, useWho } from "./model";
import {
  candidatesFor,
  linksIn,
  markOf,
  paidBatches,
  type PaidBatch,
} from "./payLink";
import { usePayLinkWords } from "./payLinkWords";
import s from "./recon.module.css";

/** One paid batch: linked already, or a bank line to pick and link. */
function Row(p: { batch: PaidBatch; period: ReconPeriod }) {
  const { lang } = useLocale();
  const say = usePayLinkWords();
  const toast = useToast();
  const who = useWho();
  const { data, state, dispatch } = useDemo();
  const r = useRecon(p.period);
  const [pick, setPick] = useState("");
  const link = linksIn(state.recon.resolutions).get(p.batch.id);
  const may = mayPrepare(state) && !r.locked;
  const name = (id: string): string =>
    data.people.person(id)?.name[lang] ?? "";
  const day = p.batch.paidOn === null ? "" : dayMonth(p.batch.paidOn, lang);
  const head = (
    <span className={s.itemMain}>
      <span className={s.itemTitle}>{p.batch.ref}</span>
      <span className={s.itemSub}>{say("pl.paid", { day })}</span>
    </span>
  );
  const amount = <Money value={fils(BigInt(p.batch.total))} size="sm" />;
  if (link !== undefined) {
    const [period, id = ""] = link.key.split("|");
    const here = period === p.period;
    return (
      <li className={s.item}>
        {head}
        <span className={s.itemSub}>{say("pl.linked")}.{" "}
          {say("pl.linkedBy", { who: name(link.by),
            day: dayMonth(link.on, lang) })}</span>
        {here && may ? (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => {
              dispatch({ type: "recon-unresolve", period: p.period,
                ids: [id] });
              toast.show(say("pl.toastUndone"));
            }}>{say("pl.undo")}</button>
        ) : amount}
      </li>
    );
  }
  const cands = candidatesFor(p.batch, r.result.exceptions,
    r.statement.lines);
  const chosen = cands.find((c) => c.exceptionId === pick) ?? cands[0];
  return (
    <li className={s.item}>
      {head}
      {cands.length === 0 || chosen === undefined ? (
        <span className={s.itemSub}>{say("pl.noLine")}</span>
      ) : (
        <label className={s.itemMain}>
          <span className="visually-hidden">{say("pl.pick",
            { ref: p.batch.ref })}</span>
          <select className={s.pick} value={chosen.exceptionId}
            disabled={!may} onChange={(e) => setPick(e.target.value)}>
            {cands.map((c) => (
              <option key={c.exceptionId} value={c.exceptionId}>
                {say("pl.option", { day: dayMonth(c.line.date, lang),
                  text: c.line.narrative })}</option>))}
          </select>
        </label>
      )}
      {may && chosen !== undefined ? (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => {
            dispatch({ type: "recon-resolve", period: p.period,
              entries: [{ id: chosen.exceptionId, res: { kind: "manual",
                ...who, message: markOf(p.batch.id) } }] });
            toast.show(say("pl.toastLinked", { ref: p.batch.ref }), () =>
              dispatch({ type: "recon-unresolve", period: p.period,
                ids: [chosen.exceptionId] }));
          }}>{say("pl.link")}</button>
      ) : amount}
    </li>
  );
}

/**
 * Supplier payments in the bank reconciliation: the batches Payables
 * has paid, each with the bank lines that carry exactly its amount.
 * The link is explicit (a person picks it) and is the exception's own
 * settlement, so it is audited with it and taken back with it. It
 * never changes the payroll figures: only a bank-side line nothing
 * else explains can be linked. Shown once the month's statement is
 * loaded.
 */
export function PayablesLink(p: { period: ReconPeriod }) {
  const say = usePayLinkWords();
  const { state } = useDemo();
  const r = useRecon(p.period);
  const batches = useMemo(() => paidBatches(world(state.payables)),
    [state.payables]);
  if (r.loaded === null || batches.length === 0) return null;
  return (
    <Card container as="section" pad="md" ariaLabel={say("pl.title")}
      className={s.stack}>
      <SectionHeader level={2} title={say("pl.title")} />
      <p className={s.note}>{say("pl.lede")}</p>
      {r.locked && <p className={s.note}>{say("pl.locked")}</p>}
      <ul className={s.list}>
        {batches.map((x) => <Row key={x.id} batch={x} period={p.period} />)}
      </ul>
    </Card>
  );
}
