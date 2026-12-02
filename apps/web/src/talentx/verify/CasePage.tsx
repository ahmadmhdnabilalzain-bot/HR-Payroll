import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { Button } from "../../ui/Button";
import { Drawer, useDrawerParam } from "../../ui/Drawer";
import { PageHead } from "../../ui/templates";
import tp from "../../ui/templates/templates.module.css";
import { Card, SectionHeader, StatusChip } from "../../ui/kit/index";
import { maskDetail } from "./access";
import { TONE } from "./Cases";
import { addMonths, allReceived, allResults, explainStatus,
  PROVIDER_LABEL, standing, statusOf, typeOf, type VerifyCase, type DocRow }
  from "./model";
import { eventsOf, undoable, useVerify, type V } from "./view";
import { Outside } from "../../shell/Outside";
import s from "./verify.module.css";

const STEPS = ["requested", "received", "checked"] as const;

function Consent({ v, c }: { v: V; c: VerifyCase }) {
  const { say } = v;
  const [date, setDate] = useState(v.data.people.asOf);
  const [note, setNote] = useState("");
  return (
    <Card as="section" labelledBy="vc-consent" pad="md" container>
      <div className={s.stack}>
        <SectionHeader id="vc-consent" title={say("consent.title")} />
        {c.consent !== null ? (
          <p className={s.text}>{say("consent.done", { date: v.day(
            c.consent.date), name: v.who(c.consent.by) })} {c.consent.note}</p>
        ) : (
          <>
            <p className={s.muted}>{say("consent.need")}</p>
            {v.rights.edit && (
              <form className={s.form} onSubmit={(e) => {
                e.preventDefault();
                if (note.trim() === "") return;
                v.act({ type: "verify-consent", caseId: c.id, date, note,
                  st: v.stamp() });
              }}>
                <label className={s.field}>{say("consent.date")}
                  <input className={s.input} type="date" value={date}
                    onChange={(e) => setDate(e.target.value)} /></label>
                <label className={s.field}>{say("consent.note")}
                  <input className={s.input} value={note}
                    onChange={(e) => setNote(e.target.value)} /></label>
                <div className={s.actions}>
                  <Button type="submit" variant="primary"
                    disabled={note.trim() === ""}>
                    {say("consent.record")}</Button>
                </div>
              </form>
            )}
          </>
        )}
        {v.rights.edit && c.consent !== null && c.started === null && (
          <div className={s.actions}>
            <Button variant="primary" onClick={() => v.act({
              type: "verify-start", caseId: c.id, st: v.stamp() })}>
              {say("start")}</Button>
          </div>
        )}
      </div>
    </Card>
  );
}

function Doc({ v, c, d }: { v: V; c: VerifyCase; d: DocRow }) {
  const { say } = v;
  const next = STEPS.find((x) => d[x] === null);
  const may = v.rights.edit && c.started !== null && c.sent === null &&
    c.closed === null && next !== undefined;
  return (
    <li className={s.row}>
      <span>
        <span className={s.text}>{d.label[v.lang]}</span>
        {STEPS.map((x) => d[x] !== null && (
          <span key={x} className={s.muted}> {say(`doc.${x}`, {
            name: v.who(d[x]!.by), date: v.day(d[x]!.on) })}</span>
        ))}
      </span>
      {may && <Button variant="secondary" onClick={() => v.act({
        type: "verify-doc", caseId: c.id, docId: d.id, step: next,
        st: v.stamp() })}>{say(`doc.do.${next}`)}</Button>}
    </li>
  );
}

function Decision({ v, c }: { v: V; c: VerifyCase }) {
  const { say } = v;
  const [reason, setReason] = useState("");
  const dec = standing(c);
  const attention = c.checks.some((r) => r.result?.outcome === "attention");
  const decide = (verdict: "cleared" | "held"): void => v.act({
    type: "verify-decide", caseId: c.id, verdict, reason, st: v.stamp() });
  return (
    <Card as="section" labelledBy="vc-decision" pad="md" container>
      <div className={s.stack}>
        <SectionHeader id="vc-decision" title={say("dec.title")} />
        {dec === null && c.decision !== null && c.signoff !== null && (
          <p className={s.text}>{say("dec.declined", { name: v.who(
            c.signoff.by) })}</p>
        )}
        {dec !== null ? (
          <p className={s.text}>{say(dec.verdict === "cleared"
            ? "dec.cleared" : "dec.held", { name: v.who(dec.by),
            date: v.day(dec.on) })} {dec.reason}</p>
        ) : !allResults(c) || c.sent === null ? (
          <p className={s.muted}>{say("dec.wait")}</p>
        ) : v.rights.edit ? (
          <div className={s.form}>
            <p className={s.muted}>{say(attention ? "dec.attention"
              : "dec.ready")}</p>
            <label className={s.field}>{say("dec.reason")}
              <input className={s.input} value={reason}
                onChange={(e) => setReason(e.target.value)} /></label>
            <div className={s.actions}>
              <Button variant="primary" disabled={attention &&
                reason.trim() === ""} onClick={() => decide("cleared")}>
                {say("dec.doClear")}</Button>
              <Button variant="secondary" disabled={reason.trim() === ""}
                onClick={() => decide("held")}>{say("dec.doHold")}</Button>
            </div>
          </div>
        ) : <p className={s.muted}>{say("dec.hrDecides")}</p>}
        {dec?.verdict === "held" && (
          c.signoff !== null ? (
            <p className={s.text}>{say(c.signoff.verdict === "signed"
              ? "sign.signed" : "sign.declined", { name: v.who(
              c.signoff.by), date: v.day(c.signoff.on) })}</p>
          ) : (
            <>
              <p className={s.muted}>{say("sign.waiting")}</p>
              {v.rights.signoff && (
                <div className={s.actions}>
                  <Button variant="primary" onClick={() => v.act({
                    type: "verify-signoff", caseId: c.id, verdict: "signed",
                    st: v.stamp() })}>{say("sign.do")}</Button>
                  <Button variant="secondary" onClick={() => v.act({
                    type: "verify-signoff", caseId: c.id,
                    verdict: "declined", st: v.stamp() })}>
                    {say("sign.decline")}</Button>
                </div>
              )}
            </>
          )
        )}
      </div>
    </Card>
  );
}

export function CasePage({ id }: { id: string }) {
  const v = useVerify();
  const { say } = v;
  const [why, setWhy] = useDrawerParam("why");
  const c = v.fold.cases.find((x) => x.id === id);
  if (!v.rights.read) return <Outside />;
  if (c === undefined) {
    return (
      <div className={tp.page}>
        <PageHead title={say("case.missing")} />
        <p><a className={s.link} href={hrefOf("talent-verify")}>
          {say("case.back")}</a></p>
      </div>
    );
  }
  const cand = v.cands.find((x) => x.id === c.candidateId);
  const st = statusOf(c);
  const ex = explainStatus(c);
  const undo = undoable(v.state, c.id, v.state.role);
  const canClose = c.closed === null && v.rights.edit && (() => {
    const d = standing(c);
    return d !== null && (d.verdict === "cleared" ||
      c.signoff?.verdict === "signed");
  })();
  const keep = c.closed === null ? null : addMonths(c.closed.on,
    v.fold.settings.retentionMonths);
  const mask = (x: string): string => maskDetail(v.state.role, x);
  return (
    <div className={tp.page}>
      <PageHead title={v.nameOf(c.candidateId)} lede={say("case.lede")}
        back={{ label: say("case.back"), href: hrefOf("talent-verify") }}
        badge={<StatusChip tone={TONE[st]}>
          {say(`status.${st}`)}</StatusChip>}
        actions={<Button variant="secondary" onClick={() => setWhy(true)}>
          {say("why.open")}</Button>} />
      <Card as="section" labelledBy="vc-cand" pad="md" informational>
        <div className={s.stack}>
          <SectionHeader id="vc-cand" title={say("cand.title")} />
          <p className={s.text}>{say("provider")}: {PROVIDER_LABEL}</p>
          <p className={s.text}>{say("cand.nat")}: {mask(
            cand?.nationality ?? "")}</p>
          <p className={s.text}>{say("cand.email")}: {mask(
            cand?.email ?? "")}</p>
          <p className={s.text}>{say("cand.phone")}: {mask(
            cand?.phone ?? "")}</p>
        </div>
      </Card>
      <Consent v={v} c={c} />
      <Card as="section" labelledBy="vc-docs" pad="md" container>
        <div className={s.stack}>
          <SectionHeader id="vc-docs" title={say("docs.title")} />
          <ul className={s.list}>
            {c.docs.map((d) => <Doc key={d.id} v={v} c={c} d={d} />)}
          </ul>
          {v.rights.edit && c.started !== null && c.sent === null &&
            c.closed === null && (
            <div className={s.actions}>
              <Button variant="primary" disabled={!allReceived(c)}
                onClick={() => v.act({ type: "verify-send", caseId: c.id,
                  st: v.stamp() })}>{say("send")}</Button>
              {!allReceived(c) && <span className={s.muted}>
                {say("send.need")}</span>}
            </div>
          )}
          {c.sent !== null && <p className={s.muted}>{say("sent.done",
            { name: v.who(c.sent.by), date: v.day(c.sent.on) })}</p>}
        </div>
      </Card>
      <Card as="section" labelledBy="vc-checks" pad="md" container>
        <div className={s.stack}>
          <SectionHeader id="vc-checks" title={say("checks.title")} />
          <ul className={s.list}>
            {c.checks.map((r) => (
              <li key={r.type} className={s.row}>
                <span>{typeOf(v.fold.settings, r.type)?.label[v.lang] ??
                  r.type}</span>
                {r.result !== null ? (
                  <StatusChip tone={r.result.outcome === "attention"
                    ? "attention" : "positive"}>{say("res.label")}: {say(
                    `res.${r.result.outcome}`)}</StatusChip>
                ) : v.rights.edit && c.sent !== null && c.closed === null ? (
                  <Button variant="secondary" onClick={() => v.act({
                    type: "verify-result", caseId: c.id, check: r.type,
                    st: v.stamp() })}>{say("res.enter")}</Button>
                ) : <span className={s.muted}>{say("res.none")}</span>}
              </li>
            ))}
          </ul>
          <p className={s.muted}>{say("res.note")}</p>
        </div>
      </Card>
      <Decision v={v} c={c} />
      <Card as="section" labelledBy="vc-close" pad="md" container>
        <div className={s.stack}>
          <SectionHeader id="vc-close" title={say("close.title")} />
          {c.closed !== null ? (
            <p className={s.text}>{say("close.done", { name: v.who(
              c.closed.by), date: v.day(c.closed.on), keep: v.day(keep ?? ""),
            n: v.fold.settings.retentionMonths })}</p>
          ) : <p className={s.muted}>{say("close.need")}</p>}
          <div className={s.actions}>
            {canClose && <Button variant="primary" onClick={() => v.act({
              type: "verify-close", caseId: c.id, st: v.stamp() })}>
              {say("close.do")}</Button>}
            {undo !== null && <Button variant="quiet" onClick={() => v.act({
              type: "verify-undo", caseId: c.id, st: v.stamp() })}>
              {say("undo")}</Button>}
          </div>
        </div>
      </Card>
      <Card as="section" labelledBy="vc-hist" pad="md" informational>
        <div className={s.stack}>
          <SectionHeader id="vc-hist" title={say("hist.title")} />
          <ul className={s.plain}>
            {eventsOf(v.state, c.id).map((e) => (
              <li key={e.seq} className={s.row}>
                <span className={s.text}>{say("hist.line", {
                  date: v.day(e.on), name: v.who(e.by),
                  what: say(`h.${e.op.k}`) })}</span>
              </li>
            ))}
          </ul>
        </div>
      </Card>
      <Drawer open={why} onClose={() => setWhy(false)}
        title={say("why.title")} lede={say("why.lede", {
          status: say(`status.${ex.status}`) })}>
        <ul className={s.plain}>
          {ex.rows.map((r) => (
            <li key={r.key} className={r.drives ? s.drives : s.text}>
              {say(r.key, r.vars)}{r.drives ? ` (${say("why.drives")})`
                : ""}</li>
          ))}
        </ul>
      </Drawer>
    </div>
  );
}
