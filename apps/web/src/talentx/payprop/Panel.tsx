import { fils } from "@payroll/engine";
import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Button } from "../../ui/Button";
import b from "../../ui/button.module.css";
import { DeclineControl } from "../../ui/decline/DeclineControl";
import { DeclineReason } from "../../ui/decline/DeclineReason";
import { Money } from "../../ui/Money";
import { StatusPill, type StatusTone } from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import { bpFromText, percentText, withinBand, type ProposalStatus }
  from "./model";
import type { Board, Row } from "./source";
import type { Stamp } from "./state";
import s from "./payprop.module.css";
import { sayIn, type WordKey } from "./words";

export const TONE: Record<ProposalStatus, StatusTone> = { open: "neutral",
  draft: "neutral", waiting: "warn", signed: "done", declined: "neutral",
  booked: "done" };

/** The working behind one proposal's figures (shown in the drawer). */
export function Working(p: { row: Row }) {
  const say = sayIn(useLocale().lang);
  const r = p.row;
  return (
    <dl className={s.dl}>
      <div><dt>{say("x.rating")}</dt><dd>{r.who.rating}</dd></div>
      <div><dt>{say("x.band")}</dt><dd>{percentText(r.band.minBp)} - {
        percentText(r.band.maxBp)}</dd></div>
      <div><dt>{say("x.basic")}</dt>
        <dd><Money value={fils(r.basic)} size="sm" /></dd></div>
      <div><dt>{say("x.pct")}</dt><dd>{percentText(r.bp)}</dd></div>
      <div><dt>{say("x.inc")}</dt>
        <dd><Money value={fils(r.increment)} size="sm" /></dd></div>
      <div><dt>{say("x.new")}</dt>
        <dd><Money value={fils(r.newBasic)} size="sm" /></dd></div>
      {r.proposal !== undefined && r.proposal.reason !== "" && (
        <div><dt>{say("x.reason")}</dt><dd>{r.proposal.reason}</dd></div>)}
    </dl>
  );
}

/** The working behind the pool bar: the sum and each contribution. */
export function PoolWorking(p: { board: Board; name(id: string): string }) {
  const say = sayIn(useLocale().lang);
  const counted = p.board.rows.filter((r) => r.proposal !== undefined &&
    r.status !== "declined").sort((a, b) =>
    a.proposal!.seq - b.proposal!.seq);
  return (
    <div>
      <dl className={s.dl}>
        <div><dt>{say("x.pool")}</dt>
          <dd><Money value={fils(p.board.pool)} size="sm" /></dd></div>
        {counted.map((r) => (
          <div key={r.key}><dt>{r.who.name}</dt>
            <dd><Money value={fils(r.increment)} size="sm" /></dd></div>))}
        <div><dt>{say("x.sum")}</dt>
          <dd><Money value={fils(p.board.used)} size="sm" /></dd></div>
        <div><dt>{say("x.left")}</dt>
          <dd><Money value={fils(p.board.pool - p.board.used)} size="sm" />
          </dd></div>
      </dl>
      <p className={s.note}>{say("x.order")}</p>
    </div>
  );
}

/** One proposal's chain, comment, percent form and its steps. */
export function Panel(p: { row: Row; board: Board; cycleId: string;
  stamp: Stamp }) {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = sayIn(lang);
  const toast = useToast();
  const r = p.row;
  const pr = r.proposal;
  const [pct, setPct] = useState(percentText(r.bp).replace("%", ""));
  const [reason, setReason] = useState(pr?.reason ?? "");
  const [note, setNote] = useState("");
  const [err, setErr] = useState<WordKey | null>(null);
  const hr = state.role === "hr";
  const gm = state.role === "gm";
  const live = !state.readOnly;
  const name = (id: string): string => data.employee(id).name.en;
  const day = (d: string): string => formatDate(d, lang);
  const act = (a: Parameters<typeof dispatch>[0], back: Parameters<
    typeof dispatch>[0] | null): void => {
    dispatch(a);
    toast.show(say("toast"), back === null ? undefined
      : () => dispatch(back));
  };
  const save = (): void => {
    const bp = bpFromText(pct);
    if (bp === null) return setErr("badPct");
    if (!withinBand(r.band, bp)) return setErr("outside");
    if (bp !== r.band.defaultBp && reason.trim() === "") {
      return setErr("needReason");
    }
    setErr(null);
    act({ type: "payprop-prepare", cycleId: p.cycleId,
      employeeId: r.who.employeeId, rating: r.who.rating, basic: r.basic,
      bp, reason, stamp: p.stamp }, pr === undefined
      ? { type: "payprop-unprepare", key: r.key } : null);
  };
  const step = (a: Parameters<typeof dispatch>[0], back: Parameters<
    typeof dispatch>[0] | null, label: WordKey, variant: "primary" |
    "secondary" = "secondary") => (
    <Button variant={variant} onClick={() => act(a, back)}>{say(label)}
    </Button>);
  const key = r.key;
  const chain: string[] = [];
  if (pr !== undefined) {
    chain.push(say("ch.hr", { name: name(pr.prepared.by),
      date: day(pr.prepared.on) }));
    if (pr.submitted !== null) chain.push(say("ch.sent", {
      name: name(pr.submitted.by), date: day(pr.submitted.on) }));
    if (pr.decision !== null) chain.push(say(pr.decision.verdict ===
      "signed" ? "ch.signed" : "ch.declined", { name: name(pr.decision.by),
      date: day(pr.decision.on) }));
    if (pr.booked !== null) chain.push(say("ch.booked", {
      name: name(pr.booked.by), date: day(pr.booked.on) }));
  }
  const editable = hr && live && (r.status === "open" || r.status ===
    "draft" || r.status === "declined");
  return (
    <div>
      <StatusPill tone={TONE[r.status]}>{say(`st.${r.status}` as WordKey)}
      </StatusPill>
      <section className={s.section}>
        <h3 className={s.h2}>{say("explain")}</h3>
        <Working row={r} />
        {r.over && <p className={s.flag}>{say("overHelp")}</p>}
      </section>
      <section className={s.section}>
        <h3 className={s.h2}>{say("chain")}</h3>
        {chain.length === 0 ? <p className={s.note}>{say("ch.none")}</p> : (
          <ol className={s.list}>{chain.map((c) => <li key={c}>{c}</li>)}
          </ol>)}
        {pr?.decision?.verdict === "declined" && (
          <DeclineReason reason={pr.decision.reason} />)}
        {pr?.comment != null && (
          <p>{say("commentFrom", { name: name(pr.comment.from) })}
            {": "}{pr.comment.text}</p>)}
        {hr && live && pr !== undefined && r.status !== "booked" && (
          pr.comment === null ? (
            <div className={s.bits}>
              <label className={s.field}>{say("commentLabel")}
                <input className={s.input} value={note}
                  onChange={(e) => setNote(e.target.value)} />
              </label>
              <Button variant="secondary" disabled={note.trim() === ""}
                onClick={() => {
                  act({ type: "payprop-comment", key, text: note,
                    from: r.who.managerId ?? p.stamp.by,
                    stamp: p.stamp }, { type: "payprop-uncomment", key });
                  setNote("");
                }}>{say("commentSave")}</Button>
            </div>
          ) : step({ type: "payprop-uncomment", key }, null,
            "uncomment"))}
      </section>
      {editable && (
        <section className={s.section}>
          <h3 className={s.h2}>{say("adjust")}</h3>
          <div className={s.grid}>
            <label className={s.field}>{say("pctLabel")}
              <input className={s.input} inputMode="decimal" value={pct}
                onChange={(e) => setPct(e.target.value)} />
            </label>
            <label className={s.field}>{say("reasonLabel")}
              <input className={s.input} value={reason}
                onChange={(e) => setReason(e.target.value)} />
            </label>
          </div>
          {err !== null && <p className={s.flag} role="alert">{say(err)}</p>}
          <div className={s.bits}>
            <Button variant="primary" onClick={save}>{say("save")}</Button>
          </div>
        </section>)}
      {live && (
        <div className={s.bits}>
          {hr && r.status === "draft" && (<>
            <Button variant="primary" disabled={r.over} onClick={() => act({
              type: "payprop-submit", key, stamp: p.stamp,
              pool: p.board.pool }, { type: "payprop-unsubmit", key })}>
              {say("submit")}</Button>
            {step({ type: "payprop-unprepare", key }, null, "unprepare")}
          </>)}
          {hr && r.status === "declined" && step({ type: "payprop-unprepare",
            key }, null, "unprepare")}
          {hr && r.status === "waiting" && step({ type: "payprop-unsubmit",
            key }, null, "unsubmit")}
          {gm && r.status === "waiting" && (<>
            {step({ type: "payprop-decide", key, verdict: "signed",
              reason: "", stamp: p.stamp }, { type: "payprop-undecide", key },
            "signOff", "primary")}
            <DeclineControl label={say("decline")}
              title={say("declineTitle")} submitLabel={say("decline")}
              className={`${b.btn} ${b.secondary}`}
              onDecline={(reason) => act({ type: "payprop-decide", key,
                verdict: "declined", reason, stamp: p.stamp },
              { type: "payprop-undecide", key })} />
          </>)}
          {gm && (r.status === "signed" || r.status === "declined") &&
            step({ type: "payprop-undecide", key }, null, "undecide")}
          {hr && r.status === "signed" && step({ type: "payprop-book", key,
            stamp: p.stamp }, { type: "payprop-unbook", key }, "book",
          "primary")}
          {hr && r.status === "booked" && step({ type: "payprop-unbook",
            key }, null, "unbook")}
        </div>)}
      {r.status === "booked" && (
        <section className={s.section}>
          <p>{say("handoff")}</p>
          <a className={s.link} href={hrefOf("pay-run", "revisions")}>
            {say("revisions")}</a>
        </section>)}
    </div>
  );
}
