import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { itemHref } from "../../item/href";
import { useRunDetail } from "../../demo/useRunDetail";
import { Card, SectionHeader } from "../../ui/kit";
import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import k from "./flow.module.css";
import { Sheet } from "../../ui/templates";
import {
  lifeOf,
  parseResultList,
  resultLines,
  rejectedOpen,
  ROUTES,
  whyNotIssue,
  type FileLine,
  type FlowWhy,
  type Marks,
  type Route,
} from "./model";
import { closeCtx } from "./close";
import { CloseCard } from "./CloseCard";
import { DemoLines, DemoMatched, DemoRead, DemoSendForm, FundsLine }
  from "./DemoChannel";
import { useRunFlow } from "./useRunFlow";
import type { WordKey } from "./words";
import { fils } from "@payroll/engine";
import s from "../PayRun.module.css";

const WHY: Partial<Record<FlowWhy, WordKey>> = {
  "not-signed": "why.notSigned", "issuer-signed": "why.issuerSigned" };

/**
 * The pay file's life on the Pay step: issued, submitted, paid or
 * returned person by person, reconciled, closed. Each step names who
 * and when. After the file is issued nothing about the run is taken
 * back: a change is a rectification, an Other payment linked to the run.
 * One file per run: a second issue is refused and names the first.
 */
export function LifeCard() {
  const api = useRunFlow();
  const { v, say, state, act, who, when } = api;
  const detail = useRunDetail();
  const toast = useToast();
  const f = v.flow;
  const file = detail.file;
  const life = lifeOf(f);
  const known: FileLine[] = file.records.map((r) => ({ line: r.line,
    name: r.name, fils: Number(r.total) }));
  const hr = v.seat === "hr";
  const { reconciled, others } = closeCtx(state, v.me);
  const issueWhy = whyNotIssue(f, { signedOff: v.signedOff, by: v.me,
    blockers: v.signs.slice(1).flatMap((x) => x === null ? [] : [x.by]),
    people: file.people, total: Number(file.total) });
  const [ask, setAsk] = useState(false);
  const [via, setVia] = useState<Route>("portal");
  const [ref, setRef] = useState("");
  const [marks, setMarks] = useState<Marks>({});
  const [pick, setPick] = useState("");
  const [why, setWhy] = useState("");
  const [paste, setPaste] = useState("");
  const [bad, setBad] = useState<string[]>([]);
  const refused = f.refused.at(-1);
  const open = rejectedOpen(f, others);
  const row = (key: string, st: "done" | "now" | "later", head: string,
    body: string, step?: string) => (
    <li key={key} className={s.lifeRow} data-state={st}>
      <strong>{head}</strong><span>{body}</span>
      {step !== undefined && (
        <a className={s.inlineLink} href={itemHref("run-step", step)}>
          {say("link.item")}</a>)}
    </li>);
  return (
    <Card variant="flat" as="section" labelledBy="life-title"
      className={k.card}>
      <SectionHeader level={3} id="life-title" title={say("life.title")}
        sub={say("life.sub")} />
      <ol className={s.life}>
        {row("issued", f.file !== null ? "done" : "now", say("life.issued"),
          f.file === null ? say("life.notIssued")
            : say("life.issuedBy", { name: who(f.file.by),
              when: when(f.file.on), file: f.file.name }), "file")}
        {row("sub", f.submit !== null ? "done" : life === "issued"
          ? "now" : "later", say("life.submitted"), f.submit === null
          ? say("life.notYet") : say("life.submittedBy", {
            name: who(f.submit.by), when: when(f.submit.on),
            via: say(`via.${f.submit.via}`) }), "sent")}
        {row("res", f.result !== null ? "done" : life === "submitted"
          ? "now" : "later", say("life.result"), f.result === null
          ? say("life.notYet") : say("life.resultBy", { name:
            who(f.result.by), when: when(f.result.on), paid:
            f.result.lines.filter((l) => l.status === "paid").length,
          back: f.result.lines.filter((l) => l.status === "rejected")
            .length }), "result")}
        {row("rec", reconciled ? "done" : "later", say("life.reconciled"),
          reconciled ? say("life.reconciledYes")
            : say("life.reconciledNo"))}
        {row("close", f.close !== null ? "done" : "later",
          say("life.closed"), f.close === null ? say("life.notYet")
            : say("life.closedBy", { name: who(f.close.by),
              when: when(f.close.on) }), "close")}
      </ol>
      {reconciled === false && f.result !== null && (
        <a className={s.inlineLink} href={hrefOf("pay-run", "recon")}>
          {say("life.openRecon")}</a>)}

      {f.file === null && hr && (
        <div className={s.lifeForm}>
          <p>{say("life.noRecall")}</p>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={issueWhy !== null}
            onClick={() => setAsk(true)}>{say("act.issue")}</button>
          <Sheet open={ask} title={say("issue.title")}
            onClose={() => setAsk(false)}>
            <p>{say("issue.text", { people: file.people })}{" "}
              <Money value={fils(BigInt(file.total))} /></p>
            <div className={s.anywayActions}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => {
                  setAsk(false);
                  act({ type: "rf-issue", run: v.run, by: v.me,
                    on: api.stamp(), name: file.fileName,
                    people: file.people, total: Number(file.total),
                    blockers: v.signs.slice(1).flatMap((x) =>
                      x === null ? [] : [x.by]) });
                  toast.show(say("toast.issued"));
                }}>{say("issue.go")}</button>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => setAsk(false)}>{say("issue.cancel")}</button>
            </div>
          </Sheet>
          {issueWhy !== null && WHY[issueWhy] !== undefined && (
            <p role="status">{say(WHY[issueWhy]!)}</p>)}
        </div>
      )}
      {f.file !== null && (
        <div className={s.lifeForm}>
          <p>{say("life.noRecallDone")}</p>
          {hr && (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => act({ type: "rf-issue", run: v.run,
                by: v.me, on: api.stamp(), name: file.fileName,
                people: file.people, total: Number(file.total),
                blockers: [] })}>{say("act.issueAgain")}</button>)}
          {refused !== undefined && (
            <p role="alert">{say("life.refused", { file: refused.file })}</p>)}
        </div>
      )}

      <FundsLine />
      {life === "issued" && hr && (
        <div className={s.lifeForm}>
          <label className={s.field}>{say("sub.via")}
            <select value={via} onChange={(e) =>
              setVia(e.target.value as Route)}>
              {ROUTES.map((r) => (
                <option key={r} value={r}>{say(`via.${r}`)}</option>))}
            </select></label>
          {via === "demo" ? <DemoSendForm known={known} /> : (<>
            <label className={s.field}>{say("sub.ref")}
              <input value={ref} maxLength={80} dir="ltr"
                onChange={(e) => setRef(e.target.value)} /></label>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={ref.trim().length < 2} onClick={() => {
                act({ type: "rf-submit", by: v.me, on: api.stamp(), via,
                  ref });
                toast.show(say("toast.submitted"));
              }}>{say("act.submit")}</button></>)}
        </div>
      )}

      {life === "submitted" && hr && f.submit?.via === "demo" && (
        <DemoRead known={known} records={file.records} />)}
      {f.result?.source === "demo" && (
        <DemoLines lines={f.result.lines} known={known} />)}
      {f.result?.source === "demo" && <DemoMatched records={file.records} />}

      {life === "submitted" && hr && f.submit?.via !== "demo" && (
        <div className={s.lifeForm}>
          <h4 className={s.blockTitle}>{say("res.title")}</h4>
          <p>{say("res.sub")}</p>
          <label className={s.field}>{say("res.line")}
            <select value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">{say("res.choose")}</option>
              {known.map((k) => (
                <option key={k.line} value={k.line}>
                  {k.line}: {k.name}</option>))}
            </select></label>
          <label className={s.field}>{say("res.why")}
            <input value={why} maxLength={200}
              onChange={(e) => setWhy(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={pick === "" || why.trim().length < 2} onClick={() => {
              setMarks({ ...marks, [Number(pick)]: { status: "rejected",
                why } });
              setPick("");
              setWhy("");
            }}>{say("res.add")}</button>
          <label className={s.field}>{say("res.paste")}
            <textarea value={paste} dir="ltr"
              // i18n-ok: example of the pasted file lines, not wording
              placeholder="12, returned, ..."
              onChange={(e) => setPaste(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={paste.trim() === ""} onClick={() => {
              const r = parseResultList(paste, known);
              setMarks({ ...marks, ...r.marks });
              setBad(r.bad);
              setPaste("");
            }}>{say("res.read")}</button>
          {bad.length > 0 && (
            <p role="alert">{say("res.bad", { n: bad.length })}</p>)}
          {Object.entries(marks).filter(([, m]) => m.status === "rejected")
            .length > 0 && (
            <ul>
              {Object.entries(marks).filter(([, m]) =>
                m.status === "rejected").map(([no, m]) => {
                const k = known.find((x) => x.line === Number(no));
                return (
                  <li key={no}>{no}: {k?.name} <Money
                    value={fils(BigInt(k?.fils ?? 0))} size="sm" />
                    {" "}{m.why}</li>);
              })}
            </ul>
          )}
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => {
              act({ type: "rf-result", by: v.me, on: api.stamp(),
                lines: resultLines(known, marks),
                source: paste === "" && bad.length === 0 ? "typed"
                  : "list" });
              toast.show(say("toast.result"));
            }}>{say("act.result")}</button>
        </div>
      )}

      {f.result !== null && open.length > 0 && (
        <p role="status">{say("life.open", { n: open.length })}{" "}
          <a className={s.inlineLink} href={hrefOf("otherpay", "new")}>
            {say("life.rectify")}</a></p>)}

      <CloseCard />
    </Card>
  );
}
