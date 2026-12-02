import { useState } from "react";
import { formatDate } from "../i18n/format";
import { postOf } from "../recruiting/log";
import type { ReqView } from "../recruiting/reqs";
import { AmountInput } from "../ui/AmountInput";
import { Button } from "../ui/Button";
import { Money } from "../ui/Money";
import { StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit/tone";
import { arrivalCount, connectorIndex, sourceOf, type Connector }
  from "./connectors";
import { movedOn, receivedBatches, statusOf, type BoardStatus }
  from "./log";
import type { Outcome } from "./state";
import { candidateRows, fill, costFromInput, useJb } from "./shared";
import { FAIL, pick, STATUS_KEY, W } from "./words";
import c from "./jobboards.module.css";

const TONE: Record<BoardStatus, KitTone> = { "not-published": "neutral",
  published: "positive", closed: "neutral", refused: "critical" };

/** One Demo connector's row for one position: its status, its steps and
 * its cost. Every step is one dispatch; an undo takes back the latest. */
export function BoardRow(p: { r: ReqView; conn: Connector; may: boolean }) {
  const { data, state, send, toast, lang } = useJb();
  const [text, setText] = useState("");
  const [bad, setBad] = useState(false);
  const v = statusOf(state.jbLog, p.r.key, p.conn.id);
  const today = data.hiring.asOf;
  const week = data.hiring.addDays(today, 7);
  const post = postOf(data, state, p.r).post;
  const name = p.conn.name[lang];
  const vars = { board: name, role: p.r.title };
  const outcome = (): Outcome => {
    const res = p.conn.build(post, today, week);
    return res.ok ? { ok: true } : { ok: false, reason: res.reason };
  };
  const onPipeline = candidateRows(data, state).filter((x) =>
    x.requisitionId === p.r.key && x.source === sourceOf(p.conn) &&
    !x.closed).length;
  const latest = state.jbLog.find((e) => e.seq === v.latestSeq);
  const blocked = latest !== undefined && latest.op.kind === "receive" &&
    movedOn(state.moveSteps, latest);
  const nextN = arrivalCount(today, connectorIndex(p.conn.id),
    receivedBatches(state.jbLog, p.r.key, p.conn.id));
  const detail = (() => {
    if (v.status === "published") return fill(pick(W.detailPublished, lang),
      { date: formatDate(v.on ?? today, lang), ref: v.ref ?? "" });
    if (v.status === "closed") return fill(pick(W.detailClosed, lang),
      { date: formatDate(v.on ?? today, lang) });
    if (v.status === "refused") return fill(pick(W.detailRefused, lang),
      { date: formatDate(v.on ?? today, lang),
        reason: v.reason === null ? "" : pick(FAIL[v.reason], lang) });
    return pick(W.detailNone, lang);
  })();
  const saveCost = () => {
    const amount = costFromInput(text);
    if (amount === null) { setBad(true); return; }
    setBad(false);
    send({ kind: "cost", reqKey: p.r.key, connectorId: p.conn.id, amount },
      fill(pick(W.didCost, lang), vars));
  };
  return (
    <li className={c.item} data-board={p.conn.id}>
      <div className={c.itemHead}>
        <strong>{name}</strong>
        <span className={c.tag}>{pick(W.demo, lang)}</span>
        <StatusChip tone={TONE[v.status]}>
          {pick(W[STATUS_KEY[v.status]], lang)}</StatusChip>
      </div>
      <p className={c.quiet}>{detail}</p>
      <p className={c.quiet}>
        {fill(pick(W.received, lang), { n: v.received })}. {fill(pick(
          W.onPipeline, lang), { n: onPipeline })}
      </p>
      {p.may && v.status === "published" && (
        <div className={c.actions}>
          <Button variant="secondary" onClick={() => send({ kind: "update",
            reqKey: p.r.key, connectorId: p.conn.id, outcome: outcome() },
          fill(pick(W.didUpdate, lang), vars))}>{pick(W.update, lang)}</Button>
          <Button variant="secondary" onClick={() => send({ kind: "close",
            reqKey: p.r.key, connectorId: p.conn.id },
          fill(pick(W.didClose, lang), vars))}>{pick(W.close, lang)}</Button>
          <Button variant="secondary" onClick={() => send({ kind: "receive",
            reqKey: p.r.key, connectorId: p.conn.id },
          fill(pick(W.didReceive, lang), { ...vars, n: nextN }))}>
            {pick(W.receive, lang)}</Button>
        </div>
      )}
      {p.may && v.latestSeq !== null && (
        <div className={c.actions}>
          <Button variant="quiet" disabled={blocked}
            onClick={() => send({ kind: "undo", of: v.latestSeq ?? 0 },
              fill(pick(W.didUndo, lang), vars))}>
            {pick(W.undo, lang)}</Button>
        </div>
      )}
      {blocked && <p className={c.quiet}>{pick(W.moved, lang)}</p>}
      {p.may && v.status !== "not-published" && (
        <div className={c.costRow}>
          <AmountInput id={`cost-${p.conn.id}`} label={pick(W.costLabel,
            lang)} value={text} onChange={setText} className={c.field} />
          <p className={c.quiet}>{pick(W.costNote, lang)}</p>
          <Button variant="secondary" onClick={saveCost}>
            {pick(W.saveCost, lang)}</Button>
          {bad && <p role="alert">
            <StatusChip tone="critical">{pick(W.costBad, lang)}</StatusChip>
          </p>}
        </div>
      )}
      {v.cost !== null && (
        <p className={c.quiet}><Money value={v.cost} size="sm" /></p>
      )}
    </li>
  );
}
