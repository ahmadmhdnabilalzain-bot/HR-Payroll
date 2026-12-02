import { useState } from "react";
import { hrefOf } from "../demo/route";
import type { ReactNode } from "react";
import { Button } from "../ui/Button";
import { Card, SectionHeader } from "../ui/kit";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { Status } from "./Status";
import { allReceived, CHECK_IDS, daysBefore, DOC_STEPS, lastStep,
  READY_AFTER_DAYS, statusOf, type CheckId, type DocRow,
  type DocStep, type Order } from "./model";
import vs from "./verifyorders.module.css";
import { TONE, type V } from "./view";

const nextStep = (r: DocRow): DocStep | null =>
  r.requested === null ? "requested" : r.received === null ? "received"
    : r.checked === null ? "checked" : null;

/** The document row's last step done, with its day. */
function stageOf(v: V, r: DocRow): string {
  const done = DOC_STEPS.filter((s) => r[s] !== null).at(-1);
  if (done === undefined) return v.say("docs.none");
  const at = r[done];
  return `${v.say(`docs.${done}`)}, ${at === null ? "" : v.day(at.on)}`;
}

/**
 * One block of the order page. `ctl` says whether it holds a control
 * (a form or a button): then it is a container, else information only.
 */
function Sec(p: { label: string; ctl: boolean; title?: boolean;
  children: ReactNode }) {
  return (
    <Card as="section" ariaLabel={p.label} container={p.ctl}
      informational={!p.ctl}>
      {p.title === false ? null : (
        <SectionHeader level={2} title={p.label} />
      )}
      {p.children}
    </Card>
  );
}

function ChecksForm({ v, o }: { v: V; o: Order }) {
  const [picked, setPicked] = useState<CheckId[]>([]);
  return (
    <form className={tp.form} onSubmit={(e) => {
      e.preventDefault();
      if (picked.length === 0) return;
      v.act({ type: "verifyorders-checks", orderId: o.id, checks: picked,
        st: v.stamp() });
    }}>
      <fieldset className={tp.field}>
        <legend>{v.say("checks.pick")}</legend>
        {CHECK_IDS.map((c) => (
          <label key={c} className={vs.check}>
            <input type="checkbox" checked={picked.includes(c)}
              onChange={(e) => setPicked(e.target.checked
                ? [...picked, c] : picked.filter((x) => x !== c))} />
            {v.say(`check.${c}`)}
          </label>
        ))}
      </fieldset>
      {picked.length === 0 && <p>{v.say("checks.need")}</p>}
      <div className={tp.formActions}>
        <Button type="submit" variant="primary"
          disabled={picked.length === 0}>{v.say("checks.go")}</Button>
      </div>
    </form>
  );
}

function ConsentForm({ v, o }: { v: V; o: Order }) {
  const [date, setDate] = useState(v.asOf);
  const [note, setNote] = useState(v.say("consent.default"));
  const ok = date !== "" && note.trim() !== "";
  return (
    <form className={tp.form} onSubmit={(e) => {
      e.preventDefault();
      if (!ok) return;
      v.act({ type: "verifyorders-consent", orderId: o.id, date,
        note, st: v.stamp() });
    }}>
      <p>{v.say("consent.first")}</p>
      <label className={tp.field}>{v.say("consent.date")}
        <input type="date" value={date} max={v.asOf}
          onChange={(e) => setDate(e.target.value)} />
      </label>
      <label className={tp.field}>{v.say("consent.note")}
        <input type="text" value={note}
          onChange={(e) => setNote(e.target.value)} />
      </label>
      <div className={tp.formActions}>
        <Button type="submit" variant="primary" disabled={!ok}>
          {v.say("consent.go")}</Button>
      </div>
    </form>
  );
}

function DecideForm({ v, o }: { v: V; o: Order }) {
  const review = o.collected !== null &&
    o.collected.rows.some((r) => r.outcome !== "clear");
  const [verdict, setVerdict] = useState<"clear" | "hold">("clear");
  const [reason, setReason] = useState("");
  const needWhy = verdict === "hold" || review;
  const ok = !needWhy || reason.trim() !== "";
  return (
    <form className={tp.form} onSubmit={(e) => {
      e.preventDefault();
      if (!ok) return;
      v.act({ type: "verifyorders-decide", orderId: o.id, verdict,
        reason, st: v.stamp() });
    }}>
      <fieldset className={tp.field}>
        <legend>{v.say("decide.title")}</legend>
        <label className={vs.check}>
          <input type="radio" name="verdict" checked={verdict === "clear"}
            onChange={() => setVerdict("clear")} />
          {v.say("decide.clear")}
        </label>
        <label className={vs.check}>
          <input type="radio" name="verdict" checked={verdict === "hold"}
            onChange={() => setVerdict("hold")} />
          {v.say("decide.hold")}
        </label>
      </fieldset>
      <label className={tp.field}>{v.say("decide.reason")}
        <textarea value={reason} onChange={(e) => setReason(e.target.value)}
          rows={3} />
      </label>
      {needWhy && !ok && <p>{v.say("decide.needWhy")}</p>}
      <div className={tp.formActions}>
        <Button type="submit" variant="primary" disabled={!ok}>
          {v.say("decide.go")}</Button>
      </div>
    </form>
  );
}

export function OrderPage({ v, id }: { v: V; id: string }) {
  const { say } = v;
  const back = { label: say("order.back"), href: hrefOf("verify-orders") };
  const o = v.orders.find((x) => x.id === id);
  if (o === undefined) {
    return (
      <div className={tp.page}>
        <PageHead title={say("order.none")} back={back} />
      </div>
    );
  }
  const st = statusOf(o, v.asOf);
  const open = o.decision === null;
  const undo = lastStep(v.log, o.id);
  const checksDone = o.checks.length > 0;
  return (
    <div className={tp.page}>
      <PageHead title={v.name(o.subject)} lede={say("order.lede")}
        back={back} badge={<Status tone={TONE[st]}>
          {say(`status.${st}`)}</Status>}
        meta={<span>{say("provider", { name: say("providerName") })}
          {" · "}{say("order.opened", { name: v.who(o.opened.by),
            date: v.day(o.opened.on) })}</span>} />
      <Sec label={say("consent.title")} ctl={o.consent === null && open}>
        {o.consent === null ? (open && <ConsentForm v={v} o={o} />) : (
          <p>{say("consent.done", { name: v.who(o.consent.by),
            date: v.day(o.consent.date), note: o.consent.note })}</p>
        )}
      </Sec>
      {o.consent !== null && (
        <Sec label={say("checks.title")} ctl={!checksDone && open}>
          {o.checks.length === 0 ? (open && <ChecksForm v={v} o={o} />) : (
            <p>{say("checks.saved", { list: o.checks.map((c) =>
              say(`check.${c}`)).join(", ") })}</p>
          )}
        </Sec>
      )}
      {o.docs.length > 0 && (
        <Sec label={say("docs.title")} ctl={open && o.sent === null}>
          <div className={vs.scroll}>
            <table className={tp.table}>
              <thead><tr><th>{say("docs.name")}</th><th>{say("status.title")}
                </th><th /></tr></thead>
              <tbody>
                {o.docs.map((r) => {
                  const next = nextStep(r);
                  return (
                    <tr key={r.id}>
                      <td>{say(`doc.${r.id}`)}</td>
                      <td>{stageOf(v, r)}</td>
                      <td>{open && o.sent === null && next !== null && (
                        <Button variant="secondary"
                          onClick={() => v.act({ type: "verifyorders-doc",
                            orderId: o.id, check: r.id, step: next,
                            st: v.stamp() })}>
                          {say(`step.${next}`)}</Button>)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Sec>
      )}
      {checksDone && open && o.sent === null && (
        <Sec label={say("send.title")} ctl>
          <div className={vs.actions}>
            <Button variant="primary" disabled={!allReceived(o)}
              onClick={() => v.act({ type: "verifyorders-send", orderId: o.id,
                st: v.stamp() })}>{say("send.go")}</Button>
          </div>
          {!allReceived(o) && <p className={vs.note}>{say("send.need")}</p>}
        </Sec>
      )}
      {o.sent !== null && (
        <Sec label={say("status.title")} ctl={false}>
          <p>{say("send.done", { name: v.who(o.sent.by),
            date: v.day(o.sent.on) })}</p>
          <p>{say("status.sentOn", { date: v.day(o.sent.on),
            ready: v.day(daysBefore(o.sent.on, -READY_AFTER_DAYS)) })}</p>
          <p><Status tone={TONE[st]}>{say(`status.${st}`)}</Status></p>
        </Sec>
      )}
      {o.sent !== null && (
        <Sec label={say("result.title")}
          ctl={o.collected === null && st === "ready" && open}>
          {o.collected === null ? (
            st === "ready" && open ? (
              <Button variant="primary"
                onClick={() => v.act({ type: "verifyorders-collect",
                  orderId: o.id, st: v.stamp() })}>
                {say("result.collect")}</Button>
            ) : <p>{say("result.wait")}</p>
          ) : (
            <>
              <ul className={vs.list}>
                {o.collected.rows.map((r) => (
                  <li key={r.check} className={vs.row}>
                    {say(`check.${r.check}`)}: {say(`outcome.${r.outcome}`)}
                  </li>
                ))}
              </ul>
              <p>{say("result.by", { name: v.who(o.collected.by),
                date: v.day(o.collected.on) })}</p>
            </>
          )}
        </Sec>
      )}
      {o.collected !== null && open && (
        <Sec label={say("decide.title")} ctl>
          <DecideForm v={v} o={o} />
        </Sec>
      )}
      {o.decision !== null && (
        <Sec label={say("decide.title")} ctl={false}>
          <p>{say("decide.done", { name: v.who(o.decision.by),
            date: v.day(o.decision.on), verdict: say(o.decision.verdict ===
              "clear" ? "decide.clear" : "decide.hold") })}</p>
          {o.decision.reason !== "" && <p>{o.decision.reason}</p>}
        </Sec>
      )}
      <Sec label={say("undo.go")} ctl={undo !== null} title={false}>
        {undo === null ? <p>{say("undo.none")}</p> : (
          <Button variant="quiet" onClick={() => v.act({
            type: "verifyorders-undo", orderId: o.id, st: v.stamp() })}>
            {say("undo.go")}</Button>
        )}
      </Sec>
    </div>
  );
}
