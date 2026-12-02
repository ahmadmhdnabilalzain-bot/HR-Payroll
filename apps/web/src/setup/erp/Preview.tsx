import { fils } from "@payroll/engine";
import { useState, type ReactNode } from "react";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { sheetOfCsv } from "../../lib/exportData";
import b from "../../ui/button.module.css";
import { DownloadData } from "../../ui/DownloadData";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import { amountsHidden, maskMoney } from "../../ui/mask";
import { Money } from "../../ui/Money";
import type { SetupErpSource } from "./source";
import s from "./erp.module.css";

/** A table in a keyboard-reachable scroll area (phones scroll it). */
function Table(p: { label: string; head: string[]; ends?: number[];
  rows: ReactNode[][]; foot?: ReactNode[] }) {
  const end = (i: number) => p.ends?.includes(i) === true ? "true" : undefined;
  return (
    <div className={s.scroll} role="region" aria-label={p.label}
      tabIndex={0}>
      <table className={s.table}>
        <thead><tr>{p.head.map((h, i) => (
          <th key={h} scope="col" data-end={end(i)}>{h}</th>))}</tr></thead>
        <tbody>{p.rows.map((r, i) => (
          <tr key={i}>{r.map((v, j) => (
            <td key={j} data-end={end(j)}>{v}</td>))}</tr>))}</tbody>
        {p.foot !== undefined && (
          <tfoot><tr>{p.foot.map((v, j) => (
            <td key={j} data-end={end(j)}>{v}</td>))}</tr></tfoot>)}
      </table>
    </div>
  );
}

/**
 * A titled block: a kit card with its title and an optional hint. The card
 * is not named by its title: a name here would also match the posting
 * table's own name ("Posting preview"), so the table is the only region
 * with that name. The heading still names the block to a reader.
 */
function Block(p: { title: string; hint?: string; children: ReactNode }) {
  return (
    <Card as="section" className={s.block}>
      <SectionHeader title={p.title} />
      {p.hint !== undefined && <p className={s.hint}>{p.hint}</p>}
      <div className={s.body}>{p.children}</div>
    </Card>
  );
}

/** What the ERP would receive: staff records and the account mapping. */
export function ErpPreview(p: { src: SetupErpSource }) {
  const { t } = useLocale();
  const { src } = p;
  return (
    <>
      <Block title={t("swSetup.erpSyncTitle")}
        hint={t("swSetup.erpSyncHint")}>
        <Table label={t("swSetup.erpSyncLabel")}
          head={[t("swSetup.erpColNumber"), t("swSetup.erpColName"),
            t("swSetup.erpColDepartment"), t("swSetup.erpColCentre"),
            t("swSetup.erpColJoined")]}
          rows={src.sync.map((r) => [r.number, r.name, r.department,
            r.costCentre, r.joined])} />
      </Block>
      <Block title={t("swSetup.erpCentresTitle")}
        hint={t("swSetup.erpCentresHint")}>
        <Table label={t("swSetup.erpCentresLabel")}
          head={[t("swSetup.erpColDepartment"), t("swSetup.erpColCentre")]}
          rows={src.centres.map((x) => [x.department, x.code])} />
      </Block>
      <Block title={t("swSetup.erpMapTitle")}
        hint={t("swSetup.erpMapHint")}>
        <Table label={t("swSetup.erpMapLabel")}
          head={[t("swSetup.erpColPayLine"), t("swSetup.erpColKind"),
            t("swSetup.erpColAccount"), t("swSetup.erpColAccountName")]}
          rows={src.mapping.map((m) => [m.source, m.kind, m.code,
            m.account])} />
      </Block>
    </>
  );
}

/** The posting preview, its totals, and a download of the file. */
export function PostingPreviewBlock(p: { src: SetupErpSource }) {
  const { t } = useLocale();
  const { posting } = p.src;
  const hide = amountsHidden(useDemo().state);
  return (
    <Block title={t("swSetup.erpPostTitle", { period: posting.period })}
      hint={posting.note}>
      <Table label={t("swSetup.erpPostLabel")}
        head={[t("swSetup.erpColAccount"), t("swSetup.erpColName"),
          t("swSetup.erpColCentre"), t("swSetup.erpColDebit"),
          t("swSetup.erpColCredit")]}
        ends={[3, 4]}
        rows={posting.lines.map((l) => [l.account, l.accountName,
          l.costCentre, l.debit === 0n ? "" : <Money value={l.debit}
            size="sm" tween={false} />, l.credit === 0n ? "" : <Money
            value={l.credit} size="sm" tween={false} />])}
        foot={[t("swSetup.erpColTotal"), posting.display.lines, "",
          <Money value={posting.debits} size="sm" tween={false} />,
          <Money value={posting.credits} size="sm" tween={false} />]} />
      <div className={s.actions}>
        <DownloadData label={t("swSetup.erpDownload",
          { file: posting.fileName })}
          filename={posting.fileName}
          source={() => [sheetOfCsv("Posting preview",
            hide ? p.src.csvMasked : p.src.csv)]} />
        <StatusChip tone={posting.balanced ? "positive" : "critical"}>
          {posting.balanced ? t("swSetup.erpBalanced")
            : t("swSetup.erpUnbalanced")}
        </StatusChip>
      </div>
    </Block>
  );
}

/** The Teams card a waiting request would send. */
export function TeamsPreview(p: { src: SetupErpSource }) {
  const { t } = useLocale();
  const hide = amountsHidden(useDemo().state);
  const m = (v: string): string => hide ? maskMoney(v) : v;
  return (
    <Block title={t("swSetup.erpCardsTitle")}
      hint={t("swSetup.erpCardsHint")}>
      <div className={s.cards}>
        {p.src.cards.map((c) => (
          <Card key={c.id} as="article" variant="flat" informational
            ariaLabel={c.title} className={s.teamsCard}>
            <div className={s.teamsBody}>
              <strong>{m(c.title)}</strong>
              {c.amount !== null && (
                <Money value={fils(BigInt(c.amount.replace(/\D/g, "")))}
                  size="md" tween={false} />)}
              <small>{m(c.detail)}</small>
              <div className={s.buttons}>{c.buttons.map((x) => (
                <span key={x} className={s.option}>{x}</span>))}</div>
            </div>
          </Card>
        ))}
      </div>
    </Block>
  );
}

/** A test of the connection: the demo says it cannot. */
export function TestConnection(p: { result: string }) {
  const { t } = useLocale();
  const [shown, setShown] = useState(false);
  return (
    <div className={s.actions}>
      <button type="button" className={`${b.btn} ${b.secondary} ${s.tap}`}
        onClick={() => setShown(true)}>{t("swSetup.erpTest")}</button>
      <span className={s.result} role="status">{shown ? p.result : ""}</span>
    </div>
  );
}
