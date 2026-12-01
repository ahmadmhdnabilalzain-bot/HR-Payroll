import { fils } from "@payroll/engine";
import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { Money } from "../ui/Money";
import { KeyValues, PageFoot, PageHead, ReportPage }
  from "../ui/templates";
import { useToast } from "../ui/Toast";
import { cell, Page, sourceWord, stateWord, useAcct, WhyLine }
  from "./bits";
import { DraftActions } from "./Decide";
import { beforeJournals } from "./claims-ledger";
import { useLedger, type LedgerApi } from "./sources";
import { whyNot } from "./state";
import { useSay, type Say, type WordKey } from "./words";
import type { Journal } from "./derive";
import jp from "./journal-pages.module.css";
import s from "./ledger.module.css";

const LIST = hrefOf("ledger", "journals");

/** The reversal form: a reason, and a new journal that swaps sides. */
function Reverse(p: { j: Journal; api: LedgerApi; say: Say }) {
  const { j, api, say } = p;
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  // A demo opening journal is the seeded history its list shows: it is
  // not reversed here (its list's own steps change it).
  if (j.reversedBy !== null || j.origin === "reversal" ||
    j.source === "opening" || !api.canAct) {
    return null;
  }
  const why = whyNot(api.s.ledgerLog, { kind: "reverse", of: j.id, reason,
    by: api.me, on: api.today });
  if (!open) {
    return (
      <div className={s.acts}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setOpen(true)}>{say("j.reverse")}</button>
      </div>
    );
  }
  return (
    <Card as="div" variant="flat" pad="md">
      <div className={s.field}>
        <label htmlFor="reverse-why">{say("j.reverseWhy")}</label>
        <textarea id="reverse-why" className={s.area} value={reason}
          onChange={(e) => setReason(e.target.value)} />
        <p className={s.note}>{say("j.reverseNote")}</p>
        <div className={s.acts}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={why !== null} onClick={() => {
              api.log({ kind: "reverse", of: j.id, reason });
              toast.show(say("j.reversed"));
              setOpen(false);
            }}>{say("j.reverseGo")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setOpen(false)}>{say("draft.cancel")}</button>
        </div>
        <WhyLine why={reason === "" ? null : why} say={say} />
      </div>
    </Card>
  );
}

function Posted(p: { j: Journal; api: LedgerApi; before?: boolean }) {
  const { j, api } = p;
  const before = p.before === true;
  const say = useSay();
  const acct = useAcct();
  const { lang } = useLocale();
  const numberOf = (id: string): string => api.ledger.byId.get(id)
    ?.number ?? id;
  const who = (id: string | null): string => id === null
    ? say("j.system") : api.d.employee(id).name.en;
  const link = (id: string) => (
    <a className={s.link} href={hrefOf("ledger", "journals", id)}>
      {numberOf(id)}</a>);
  const facts = [
    { label: say("j.status"), value: before ? say("before.state")
      : stateWord(j, say, numberOf) },
    { label: say("j.source"), value: say(sourceWord(j.source)) },
    { label: say("j.entry"), value: formatDate(j.entryDate, lang) },
    { label: say("j.posting"), value: j.originalPeriod === null
      ? formatDate(j.postingDate, lang) : say("j.moved", {
        p: formatDate(j.postingDate, lang), o: j.originalPeriod }) },
    ...(j.memo === "" ? [] : [{ label: say("j.memo"), value: j.memo }]),
    ...(j.reason === null ? [] : [{ label: say("j.reason"),
      value: j.reason }]),
    { label: say("j.prepared"), value: j.preparedBy === null
      ? say("j.system") : who(j.preparedBy) },
    ...(j.signedBy === null ? [] : [{ label: say("j.signed"),
      value: who(j.signedBy) }]),
    ...(j.ruleId === null ? [] : [{ label: say("j.rule"),
      value: `${j.ruleId} v${j.ruleVersion ?? 1}` }]),
    ...((j.flags ?? []).length === 0 ? [] : [{ label: say("j.flags"),
      value: (j.flags ?? []).map((f) => say(`flag.${f}` as WordKey))
        .join("; ") }]),
    ...(j.reverses === null ? [] : [{ label: say("j.reverses"),
      value: link(j.reverses) }]),
    ...(j.reversedBy === null ? [] : [{ label: say("j.reversedBy"),
      value: link(j.reversedBy) }]),
  ];
  const rows = j.lines.map((l) => [acct(l.account), l.department ?? "",
    cell(l.debit), cell(l.credit)]);
  return (
    <ReportPage title={say("j.title", { n: j.number })}
      period={say(sourceWord(j.source))}
      crumbs={[{ label: say("journals.title"), href: LIST }]}
      figure={{ label: say("col.amount"),
        value: <Money value={fils(j.total)} size="lg" tween={false} /> }}
      chart={(
        <Card as="section" ariaLabel={say("j.status")} pad="md">
          <div className={jp.stack}>
            <KeyValues items={facts} />
            {!before && <Reverse j={j} api={api} say={say} />}
          </div>
        </Card>)}
      columns={[{ label: say("col.account") },
        { label: say("col.department") },
        { label: say("col.debit"), end: true, money: true },
        { label: say("col.credit"), end: true, money: true }]}
      rows={rows}
      total={[say("col.total"), "", { fils: fils(j.total) },
        { fils: fils(j.total) }]}
      rowHref={before ? undefined : (r) => {
        const l = j.lines[r];
        return l === undefined ? undefined
          : hrefOf("ledger", "accounts", l.account);
      }}
      note={before ? say("before.lede") : j.rolledUp ? say("j.rolled")
        : say("j.lede")}
      csvName={`journal-${j.number}.csv`} />
  );
}

/** A manual journal that has not posted: its lines and its decision. */
function Draft(p: { seq: number; api: LedgerApi }) {
  const { api } = p;
  const say = useSay();
  const acct = useAcct();
  const { lang } = useLocale();
  const log = api.s.ledgerLog;
  const j = log.find((e) => e.kind === "j-prepare" && e.seq === p.seq);
  if (j === undefined || j.kind !== "j-prepare") return null;
  const decided = log.find((e) => e.kind === "j-decide" && e.of === j.seq);
  const rows = j.lines.map((l) => [acct(l.account), l.note,
    cell(l.debit), cell(l.credit)]);
  const sum = j.lines.reduce((n, l) => n + l.debit, 0n);
  return (
    <ReportPage title={j.memo} period={say("draft.title")}
      crumbs={[{ label: say("journals.title"), href: LIST }]}
      figure={{ label: say("draft.title"), value: decided === undefined
        ? say("draft.by", { name: api.d.employee(j.by).name.en,
          date: formatDate(j.on, lang) }) : decided.kind === "j-decide"
          && decided.verdict === "decline"
          ? say("draft.declinedBy", { note: decided.note })
          : say("draft.signed") }}
      chart={(
        <Card as="section" ariaLabel={say("draft.reason")} pad="md">
          <div className={jp.stack}>
            <KeyValues items={[{ label: say("j.reason"), value: j.reason },
              { label: say("j.entry"), value: formatDate(j.date, lang) }]} />
            {decided === undefined && <DraftActions seq={j.seq}
              ledger={api} />}
          </div>
        </Card>)}
      columns={[{ label: say("col.account") }, { label: say("j.memo") },
        { label: say("col.debit"), end: true, money: true },
        { label: say("col.credit"), end: true, money: true }]}
      rows={rows}
      total={[say("col.total"), "", { fils: fils(sum) },
        { fils: fils(sum) }]}
      csvName={`journal-draft-${j.seq}.csv`} />
  );
}

/** `#/ledger/journals/<id>`: a posted journal, or one that waits. */
export function JournalPage(p: { id: string }) {
  const api = useLedger();
  const say = useSay();
  const j = api.ledger.byId.get(p.id);
  if (j !== undefined) return <Posted j={j} api={api} />;
  const old = beforeJournals(api.d, api.mode).find((x) => x.id === p.id);
  if (old !== undefined) return <Posted j={old} api={api} before />;
  const seq = /^man:(\d+)$/.exec(p.id)?.[1];
  if (seq !== undefined &&
    api.s.ledgerLog.some((e) => e.kind === "j-prepare" &&
      e.seq === Number(seq))) {
    return <Draft seq={Number(seq)} api={api} />;
  }
  return (
    <Page>
      <PageHead title={say("j.notFound")}
        crumbs={[{ label: say("journals.title"), href: LIST }]} />
      <a className={`${b.btn} ${b.secondary}`} href={LIST}>
        {say("j.back")}</a>
      <PageFoot />
    </Page>
  );
}
