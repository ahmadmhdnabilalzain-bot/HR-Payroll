import { BANK_DECIDES, personOfLine, plainFinding, type FixProposal }
  from "../data";
import { useMemo, useState } from "react";
import { hrefOf } from "../../../demo/route";
import type { PdfDoc } from "../../../pdf/types";
import { DownloadDoc } from "../../../ui/DownloadDoc";
import { useMaskText } from "../../../ui/mask";
import { Empty, PageHead } from "../../../ui/templates";
import { canAct } from "../access";
import { Basis, Btn, Chip, Guard, ipHref, Section, Strip, useDay }
  from "../parts";
import { useIp } from "../store";
import { buildWps, maskIban, wording, type WpsView } from "./model";
import s from "../ip.module.css";
import { payrollBank } from "../../../tenant/say";

/**
 * `#/intel-pay/wps`: every problem the file has, in plain words, with a
 * proposed fix a person picks, and a re-check. A fix edits a COPY of
 * the file in this screen; the pay run and its real file are never
 * written (the pay run's own Fix step does that). Bank rule notes are
 * data a person enters with a source. With the setting "does not apply"
 * the page says "Bank file check" and uses no WPS wording.
 */
export function Wps() {
  return <Guard page="wps"><Body /></Guard>;
}

function Body() {
  const ip = useIp();
  const { c, settings, log, viewer } = ip;
  const [pasted, setPasted] = useState<string | null>(null);
  const [rechecked, setRechecked] = useState<number | null>(null);
  const w = wording(settings.wpsApplies);
  const v = useMemo(() => buildWps(c, log, pasted), [c, log, pasted]);
  const act = canAct(viewer) && viewer.role === "hr";
  const who = (line: number): string => {
    const pid = personOfLine(v.text, line);
    return c.employees.find((e) => e.labourPersonId === pid)?.fullName ??
      "The file's last line";
  };
  const open = v.after.proposals;
  return (
    <section className={s.page} aria-labelledby="ip-wps">
      <PageHead id="ip-wps" title={w.title}
        state={v.after.findings.length === 0
          ? { word: "Clean", tone: "success" }
          : { word: `${String(v.after.findings.length)} to fix`,
            tone: "warning" }}
        lede={`Problems in the ${w.file} before it goes to ` +
          `${payrollBank()}, each with a proposed fix you pick, then a ` +
          "check again."}
        actions={<DownloadDoc filename={w.slug}
          doc={() => wpsDoc(v, w, who)} />} />
      <p className={s.note}>{settings.wpsApplies === "no"
        ? "The wage protection system does not apply to this company, so " +
          `this is a check of ${payrollBank()} file only. `
        : settings.wpsApplies === "unconfirmed"
          ? "Whether the wage protection system applies is not confirmed; " +
            "it is treated as applying. " : ""}
        <a href={ipHref("settings")}>Change this in the settings</a>.</p>
      <SourceBox v={v} act={act} pasted={pasted} setPasted={setPasted}
        reset={() => setRechecked(null)} />
      <Strip items={[
        { label: "Lines in the file", value: String(v.text.split(/\r?\n/)
          .filter((l) => l !== "").length) },
        { label: "Problems found", value: String(v.before.findings.length) },
        { label: "Fixed in this copy", value: String(v.applied) },
        { label: "Left", value: String(v.after.findings.length) }]} />
      <Section id="ip-wps-fix" title="Fix list"
        lede="Nothing changes until you pick a fix. A fix edits the copy
          below, never the pay run.">
        {open.length === 0 ? <Empty compact title="Nothing to fix"
          why="The check finds no problem in this copy." /> : (
          <ul className={s.cards}>
            {open.map((p) => <Fix key={p.id} p={p} who={who(p.line)}
              act={act} />)}
          </ul>)}
        <div className={s.actions}>
          <Btn kind="primary" label="Check again" onClick={() =>
            setRechecked(v.after.findings.length)} />
        </div>
        {rechecked === null ? null : (
          <p className={s.note} role="status">Checked again: {String(
            v.before.findings.length - rechecked)} of {String(
            v.before.findings.length)} problems cleared, {String(rechecked)}
            {" "}left. {v.after.notes.length === 0 ? "" : `${String(
              v.after.notes.length)} of your bank notes also apply.`}</p>)}
        {v.applied > 0 && act ? (
          <div className={s.actions}>
            <Btn label="Undo the last fix" onClick={() => {
              const last = [...log].reverse().find((e) =>
                e.kind === "wps-fix");
              if (last !== undefined) ip.undo(last.seq);
            }} />
          </div>) : null}
      </Section>
      <Notes v={v} act={act} />
      <Basis>{BANK_DECIDES()} The bank-code table held here is partial and
        old.</Basis>
    </section>
  );
}

function SourceBox(p: { v: WpsView; act: boolean; pasted: string | null;
  setPasted: (t: string | null) => void; reset: () => void }) {
  const ip = useIp();
  const [text, setText] = useState("");
  return (
    <section className={s.card} aria-labelledby="ip-wps-src">
      <h2 className={s.cardTitle} id="ip-wps-src">What is being checked</h2>
      <p className={s.muted}>{p.pasted !== null ? "Text you pasted."
        : p.v.sample ? "A sample file with faults added, to walk through " +
          "the fixes." : "This month's file, as the pay run builds it."}</p>
      <div className={s.actions}>
        <Btn label={p.v.sample ? "Back to this month's file"
          : "Load the sample with faults"} disabled={!p.act ||
          p.pasted !== null} onClick={() => {
          p.reset();
          ip.step({ kind: "wps-sample", active: !p.v.sample },
            p.v.sample ? "Back to the real file" : "Sample file loaded");
        }} />
        <Btn label="Open the pay run's fix step"
          href={hrefOf("pay-run", "fix")} />
      </div>
      <div className={s.field}>
        <label htmlFor="ip-wps-paste">Or paste file text to check</label>
        <textarea id="ip-wps-paste" className={s.area} value={text}
          onChange={(e) => setText(e.target.value)} />
      </div>
      <div className={s.actions}>
        <Btn label="Check this text" disabled={text.trim() === ""}
          onClick={() => { p.reset(); p.setPasted(text.trim()); }} />
        {p.pasted === null ? null : <Btn label="Clear the pasted text"
          onClick={() => { p.setPasted(null); setText(""); }} />}
      </div>
    </section>
  );
}

function Fix(p: { p: FixProposal; who: string; act: boolean }) {
  const ip = useIp();
  const mask = useMaskText();
  const { p: x } = p;
  const tail = (v: string): string => `ending ${v.slice(-4)}`;
  const cur = x.kind === "iban" || x.kind === "none" && /^AE/.test(x.current)
    ? maskIban(x.current) : /^\d{9}$/.test(x.current)
      ? `Routing code ${tail(x.current)}`
      : /^\d+(\.\d+)?$/.test(x.current) ? mask(`AED ${x.current}`)
        : x.current;
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h3 className={s.cardTitle}>{x.plain}</h3>
        <Chip>{p.who}, line {x.line}</Chip>
      </div>
      <p className={s.muted}>Now: <span className="tabular">{cur}</span></p>
      {x.choices.length === 0 ? <p>{x.advice}</p> : (
        <ul className={s.list}>
          {x.choices.map((c) => (
            <li key={c.id} className={s.item}>
              <span className="tabular">{x.kind === "iban"
                ? maskIban(c.value) : x.kind === "routing"
                  ? `Routing code ${tail(c.value)}` : mask(`AED ${
                    c.value}`)}</span>
              <Btn kind="primary" label="Use this fix" disabled={!p.act}
                onClick={() => ip.step({ kind: "wps-fix", fixId: x.id,
                  choice: c.value }, "Fix applied to the copy")} />
            </li>))}
        </ul>)}
    </li>
  );
}

function Notes(p: { v: WpsView; act: boolean }) {
  const ip = useIp();
  const day = useDay();
  const [bank, setBank] = useState("");
  const [text, setText] = useState("");
  const [src, setSrc] = useState("");
  const [type, setType] = useState("");
  const [val, setVal] = useState("");
  const ok = bank !== "" && text.trim() !== "" && src.trim() !== "" &&
    (type === "" || val.trim() !== "");
  return (
    <Section id="ip-wps-notes" title="Bank rule notes"
      lede={`Format notes a person entered from ${payrollBank()}'s own ` +
        "guide. A note with no check is a reminder and is never claimed " +
        "as checked. A note without a source cannot be saved."}>
      <ul className={s.cards}>
        {p.v.profiles.filter((b) => b.notes.length > 0).map((b) => (
          <li key={b.id} className={s.card}>
            <h3 className={s.cardTitle}>{b.bank}</h3>
            <ul className={s.list}>
              {b.notes.map((n) => (
                <li key={n.id} className={s.item}>
                  <span>{n.text}<span className={s.muted}> Source: {
                    n.source}. Entered by {ip.name(n.enteredBy)} on {
                    day(n.enteredOn)}.{n.check === null ? " Reminder only."
                    : ` Checked: ${n.check.type === "iban-bank-id"
                      ? "IBAN bank digits" : "routing code"} ${
                      n.check.value}.`}</span></span>
                </li>))}
            </ul>
          </li>))}
      </ul>
      {p.act ? (
        <div className={s.form}>
          <div className={s.field}><label htmlFor="ip-n-bank">Bank</label>
            <select id="ip-n-bank" className={s.select} value={bank}
              onChange={(e) => setBank(e.target.value)}>
              <option value="">Choose a bank</option>
              {p.v.profiles.map((b) => <option key={b.id} value={b.id}>
                {b.bank}</option>)}
            </select></div>
          <div className={s.field}><label htmlFor="ip-n-text">Note</label>
            <input id="ip-n-text" className={s.input} value={text}
              onChange={(e) => setText(e.target.value)} /></div>
          <div className={s.field}><label htmlFor="ip-n-src">Source (the
            bank's document and date)</label>
            <input id="ip-n-src" className={s.input} value={src}
              onChange={(e) => setSrc(e.target.value)} /></div>
          <div className={s.field}><label htmlFor="ip-n-type">Check (
            optional)</label>
            <select id="ip-n-type" className={s.select} value={type}
              onChange={(e) => setType(e.target.value)}>
              <option value="">Reminder only</option>
              <option value="iban-bank-id">IBAN bank digits equal</option>
              <option value="routing-code">Routing code equals</option>
            </select></div>
          {type === "" ? null : (
            <div className={s.field}><label htmlFor="ip-n-val">Value
              </label>
              <input id="ip-n-val" className={s.input} value={val}
                onChange={(e) => setVal(e.target.value)} /></div>)}
          <Btn kind="primary" label="Save note" disabled={!ok} onClick={() => {
            ip.step({ kind: "wps-note", profileId: bank, text: text.trim(),
              source: src.trim(), check: type === "" ? null : {
                type: type as "iban-bank-id" | "routing-code",
                value: val.trim() } }, "Note saved");
            setText(""); setSrc(""); setType(""); setVal("");
          }} />
        </div>) : null}
    </Section>
  );
}

function wpsDoc(v: WpsView, w: ReturnType<typeof wording>,
  who: (line: number) => string): PdfDoc {
  return { kind: "report", landscape: true, title: w.title,
    subtitle: v.sample ? "Sample file with faults" : "This month's file",
    sections: [
      { heading: "Problems found", table: { columns: ["Person", "Line",
        "Problem"], rows: v.before.findings.map((f) => [who(f.line), f.line,
        plainFinding(f)]) } },
      { heading: "Left after the fixes applied to the copy", table: {
        columns: ["Person", "Line", "Problem"],
        rows: v.after.findings.map((f) => [who(f.line), f.line,
          plainFinding(f)]) } },
      { heading: "Basis", paragraphs: [BANK_DECIDES()] }] };
}
