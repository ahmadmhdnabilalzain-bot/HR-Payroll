import { BANK_DECIDES, personOfLine, plainFinding, type FixProposal }
  from "../data";
import { useMemo, useState } from "react";
import { hrefOf } from "../../../demo/route";
import { useLocale } from "../../../i18n/LocaleProvider";
import type { T } from "../../../i18n/t";
import type { PdfDoc } from "../../../pdf/types";
import { DownloadDoc } from "../../../ui/DownloadDoc";
import { Card, SectionHeader } from "../../../ui/kit";
import { useMaskText } from "../../../ui/mask";
import { Empty, PageHead } from "../../../ui/templates";
import { canAct } from "../access";
import { Basis, Btn, Chip, Guard, ipHref, Note, Section, Strip, useDay }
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
  const { t } = useLocale();
  const { c, settings, log, viewer } = ip;
  const [pasted, setPasted] = useState<string | null>(null);
  const [rechecked, setRechecked] = useState<number | null>(null);
  const w = wording(settings.wpsApplies);
  const v = useMemo(() => buildWps(c, log, pasted), [c, log, pasted]);
  const act = canAct(viewer) && viewer.role === "hr";
  const who = (line: number): string => {
    const pid = personOfLine(v.text, line);
    return c.employees.find((e) => e.labourPersonId === pid)?.fullName ??
      t("swIntelPay.wpsLastLine");
  };
  const open = v.after.proposals;
  return (
    <section className={s.page} aria-labelledby="ip-wps">
      <PageHead id="ip-wps" title={w.title}
        state={v.after.findings.length === 0
          ? { word: t("swW2E.wpsClean"), tone: "success" }
          : { word: t("swW2E.wpsToFix",
            { n: String(v.after.findings.length) }), tone: "warning" }}
        lede={t("swIntelPay.wpsLede", { file: w.file,
          bank: payrollBank() })}
        actions={<DownloadDoc filename={w.slug}
          doc={() => wpsDoc(t, v, w, who)} />} />
      <Note controls>{settings.wpsApplies === "no"
        ? `${t("swIntelPay.wpsNoteNo", { bank: payrollBank() })} `
        : settings.wpsApplies === "unconfirmed"
          ? `${t("swIntelPay.wpsNoteUnconfirmed")} ` : ""}
        <a href={ipHref("settings")}>{t("swIntelPay.wpsChange")}</a>.</Note>
      <SourceBox v={v} act={act} pasted={pasted} setPasted={setPasted}
        reset={() => setRechecked(null)} />
      <Strip items={[
        { label: t("swIntelPay.wpsLines"), value: String(v.text.split(/\r?\n/)
          .filter((l) => l !== "").length) },
        { label: t("swIntelPay.wpsProblems"),
          value: String(v.before.findings.length) },
        { label: t("swIntelPay.wpsFixed"), value: String(v.applied) },
        { label: t("swIntelPay.depColLeft"),
          value: String(v.after.findings.length) }]} />
      <Section id="ip-wps-fix" title={t("swIntelPay.wpsFixList")}
        lede={t("swIntelPay.wpsFixLede")}>
        {open.length === 0 ? <Empty compact
          title={t("swW2E.wpsNothingTitle")}
          why={t("swW2E.wpsNothingWhy")} /> : (
          <ul className={s.cards}>
            {open.map((p) => <Fix key={p.id} p={p} who={who(p.line)}
              act={act} />)}
          </ul>)}
        <div className={s.actions}>
          <Btn kind="primary" label={t("swIntelPay.wpsCheckAgain")}
            onClick={() =>
            setRechecked(v.after.findings.length)} />
        </div>
        {rechecked === null ? null : (
          <Note role="status">{t("swIntelPay.wpsRechecked", {
            cleared: v.before.findings.length - rechecked,
            total: v.before.findings.length, rest: rechecked })}
            {" "}{v.after.notes.length === 0 ? "" : t(
              "swIntelPay.wpsNotesApply", { count: v.after.notes.length })}
          </Note>)}
        {v.applied > 0 && act ? (
          <div className={s.actions}>
            <Btn label={t("swIntelPay.wpsUndoLast")} onClick={() => {
              const last = [...log].reverse().find((e) =>
                e.kind === "wps-fix");
              if (last !== undefined) ip.undo(last.seq);
            }} />
          </div>) : null}
      </Section>
      <Notes v={v} act={act} />
      <Basis>{BANK_DECIDES()} {t("swIntelPay.wpsBankCodes")}</Basis>
    </section>
  );
}

function SourceBox(p: { v: WpsView; act: boolean; pasted: string | null;
  setPasted: (t: string | null) => void; reset: () => void }) {
  const ip = useIp();
  const { t } = useLocale();
  const [text, setText] = useState("");
  return (
    <Card variant="flat" as="section" labelledBy="ip-wps-src" pad="md"
      container>
      <SectionHeader level={2} id="ip-wps-src"
        title={t("swIntelPay.wpsChecking")} />
      <p className={s.muted}>{p.pasted !== null
        ? t("swIntelPay.wpsPasted") : p.v.sample
          ? t("swIntelPay.wpsSampleNote") : t("swIntelPay.wpsMonthNote")}</p>
      <div className={s.actions}>
        <Btn label={p.v.sample ? t("swIntelPay.wpsBackMonth")
          : t("swIntelPay.wpsLoadSample")} disabled={!p.act ||
          p.pasted !== null} onClick={() => {
          p.reset();
          ip.step({ kind: "wps-sample", active: !p.v.sample },
            p.v.sample ? "Back to the real file" : "Sample file loaded");
        }} />
        <Btn label={t("swIntelPay.wpsOpenFix")}
          href={hrefOf("pay-run", "fix")} />
      </div>
      <div className={s.field}>
        <label htmlFor="ip-wps-paste">{t("swIntelPay.wpsPasteLabel")}</label>
        <textarea id="ip-wps-paste" className={s.area} value={text}
          onChange={(e) => setText(e.target.value)} />
      </div>
      <div className={s.actions}>
        <Btn label={t("swIntelPay.wpsCheckText")} disabled={text.trim() === ""}
          onClick={() => { p.reset(); p.setPasted(text.trim()); }} />
        {p.pasted === null ? null : <Btn label={t("swIntelPay.wpsClear")}
          onClick={() => { p.setPasted(null); setText(""); }} />}
      </div>
    </Card>
  );
}

function Fix(p: { p: FixProposal; who: string; act: boolean }) {
  const ip = useIp();
  const { t } = useLocale();
  const mask = useMaskText();
  const { p: x } = p;
  const tail = (v: string): string => t("swIntelPay.wpsEnding",
    { digits: v.slice(-4) });
  const cur = x.kind === "iban" || x.kind === "none" && /^AE/.test(x.current)
    ? maskIban(x.current) : /^\d{9}$/.test(x.current)
      ? t("swIntelPay.wpsRouting", { tail: tail(x.current) })
      : /^\d+(\.\d+)?$/.test(x.current) ? mask(`AED ${x.current}`)
        : x.current;
  return (
    <Card as="li" variant="flat" pad="md" container>
      <SectionHeader level={3} title={x.plain} action={(
        <Chip>{t("swIntelPay.wpsWhoLine",
          { who: p.who, line: x.line })}</Chip>)} />
      <p className={s.muted}>{t("swIntelPay.wpsNow")} <span className="tabular">
        {cur}</span></p>
      {x.choices.length === 0 ? <p>{x.advice}</p> : (
        <ul className={s.list}>
          {x.choices.map((c) => (
            <li key={c.id} className={s.item}>
              <span className="tabular">{x.kind === "iban"
                ? maskIban(c.value) : x.kind === "routing"
                  ? t("swIntelPay.wpsRouting", { tail: tail(c.value) })
                    : mask(`AED ${
                    c.value}`)}</span>
              <Btn kind="primary" label={t("swIntelPay.wpsUseFix")}
                disabled={!p.act}
                onClick={() => ip.step({ kind: "wps-fix", fixId: x.id,
                  choice: c.value }, "Fix applied to the copy")} />
            </li>))}
        </ul>)}
    </Card>
  );
}

function Notes(p: { v: WpsView; act: boolean }) {
  const ip = useIp();
  const { t } = useLocale();
  const day = useDay();
  const [bank, setBank] = useState("");
  const [text, setText] = useState("");
  const [src, setSrc] = useState("");
  const [type, setType] = useState("");
  const [val, setVal] = useState("");
  const ok = bank !== "" && text.trim() !== "" && src.trim() !== "" &&
    (type === "" || val.trim() !== "");
  return (
    <Section id="ip-wps-notes" title={t("swIntelPay.wpsNotesTitle")}
      lede={t("swIntelPay.wpsNotesLede", { bank: payrollBank() })}>
      <ul className={s.cards}>
        {p.v.profiles.filter((b) => b.notes.length > 0).map((b) => (
          <Card key={b.id} as="li" variant="flat" pad="md" informational>
            <SectionHeader level={3} title={b.bank} />
            <ul className={s.list}>
              {b.notes.map((n) => (
                <li key={n.id} className={s.item}>
                  <span>{n.text}<span className={s.muted}>{" "}
                    {t("swIntelPay.wpsNoteMeta", { source: n.source,
                      name: ip.name(n.enteredBy),
                      date: day(n.enteredOn) })}{" "}
                    {n.check === null ? t("swIntelPay.wpsReminderDot")
                      : t("swIntelPay.wpsChecked", {
                        what: n.check.type === "iban-bank-id"
                          ? t("swIntelPay.wpsIbanDigits")
                          : t("swIntelPay.wpsRoutingWord"),
                        value: n.check.value })}</span></span>
                </li>))}
            </ul>
          </Card>))}
      </ul>
      {p.act ? (
        <div className={s.form}>
          <div className={s.field}><label
            htmlFor="ip-n-bank">{t("swIntelPay.wpsBank")}</label>
            <select id="ip-n-bank" className={s.select} value={bank}
              onChange={(e) => setBank(e.target.value)}>
              <option value="">{t("swIntelPay.wpsChooseBank")}</option>
              {p.v.profiles.map((b) => <option key={b.id} value={b.id}>
                {b.bank}</option>)}
            </select></div>
          <div className={s.field}><label
            htmlFor="ip-n-text">{t("swIntelPay.latColNote")}</label>
            <input id="ip-n-text" className={s.input} value={text}
              onChange={(e) => setText(e.target.value)} /></div>
          <div className={s.field}><label htmlFor="ip-n-src">
            {t("swIntelPay.wpsSource")}</label>
            <input id="ip-n-src" className={s.input} value={src}
              onChange={(e) => setSrc(e.target.value)} /></div>
          <div className={s.field}><label htmlFor="ip-n-type">
            {t("swIntelPay.wpsCheckOptional")}</label>
            <select id="ip-n-type" className={s.select} value={type}
              onChange={(e) => setType(e.target.value)}>
              <option value="">{t("swIntelPay.wpsReminderOnly")}</option>
              <option value="iban-bank-id">
                {t("swIntelPay.wpsIbanEqual")}</option>
              <option value="routing-code">
                {t("swIntelPay.wpsRoutingEquals")}</option>
            </select></div>
          {type === "" ? null : (
            <div className={s.field}><label htmlFor="ip-n-val">
              {t("swIntelPay.wpsValue")}</label>
              <input id="ip-n-val" className={s.input} value={val}
                onChange={(e) => setVal(e.target.value)} /></div>)}
          <Btn kind="primary" label={t("swIntelPay.wpsSaveNote")} disabled={!ok}
            onClick={() => {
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

function wpsDoc(t: T, v: WpsView, w: ReturnType<typeof wording>,
  who: (line: number) => string): PdfDoc {
  const cols = [t("swIntelPay.latPerson"), t("swIntelPay.wpsColLine"),
    t("swIntelPay.wpsColProblem")];
  return { kind: "report", landscape: true, title: w.title,
    subtitle: v.sample ? t("swIntelPay.wpsDocSample")
      : t("swIntelPay.wpsDocMonth"),
    sections: [
      { heading: t("swIntelPay.wpsProblems"), table: { columns: cols,
        rows: v.before.findings.map((f) => [who(f.line), f.line,
        plainFinding(f)]) } },
      { heading: t("swIntelPay.wpsLeftAfter"), table: {
        columns: cols,
        rows: v.after.findings.map((f) => [who(f.line), f.line,
          plainFinding(f)]) } },
      { heading: t("swIntelPay.basis"), paragraphs: [BANK_DECIDES()] }] };
}
