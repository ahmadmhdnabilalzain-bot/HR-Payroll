import { sheetOfCsv } from "../../lib/exportData";
import type { Sheet } from "../../lib/xlsx";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { amountsHidden, maskCsvColumns, useMaskText }
  from "../../ui/mask";
import { DownloadData } from "../../ui/DownloadData";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import { useToast } from "../../ui/Toast";
import { FilterList } from "../../ui/templates";
import { Card } from "../../ui/kit";
import type { AccessData } from "./data";
import { Status, type Tone } from "./ui";
import s from "./access.module.css";

const COLUMN: Record<string, MessageKey> = {
  number: "swSetup.importColNumber", email: "swSetup.importColEmail",
  department: "swSetup.importColDepartment",
  leaving: "swSetup.importColLeaving", basic: "swSetup.importColBasic" };

/** S37: a file from the old system, checked row by row. */
export function Import(p: { d: AccessData }) {
  const { sample } = p.d;
  const toast = useToast();
  const { state } = useDemo();
  const mask = useMaskText();
  const { t } = useLocale();
  /** A column name for the "To look at" cell; IBAN stays Latin. */
  const colName = (c: string): string => {
    const k = COLUMN[c];
    return k === undefined ? c.toUpperCase() === "IBAN" ? "IBAN" : c : t(k);
  };
  // The IT manager sees no one's pay: the sample's salary and IBAN
  // columns are masked in the file it downloads.
  const fileText = amountsHidden(state) ? maskCsvColumns(sample.text,
    ["Basic salary (AED)", "IBAN"]) : sample.text;
  const tone = (st: string): Tone => st === "ready" ? "ok"
    : st === "warning" ? "warn" : "danger";
  const fixes = sample.rows.filter((r) => r.problems.length > 0);
  return (
    <div>
      <FilterList title={t("swSetup.importTitle")}
        lede={`${sample.summaryText}`}
        rows={sample.rows} rowKey={(r) => String(r.line)}
        searchText={(r) => `${r.values.name} ${r.values.number}`}
        segments={[{ id: "all", label: t("swSetup.shAll"), match: () => true },
          { id: "ready", label: t("swSetup.importSegReady"),
            match: (r) => r.status === "ready" },
          { id: "warning", label: t("swSetup.importSegReview"),
            match: (r) => r.status === "warning" },
          { id: "error", label: t("swSetup.importSegFix"),
            match: (r) => r.status === "error" }]}
        actions={(
          <>
            <DownloadData label={t("swSetup.importDownload")}
              filename={sample.fileName}
              source={() => [sheetOfCsv("Import sample", fileText)]} />
            <button type="button" className={`${b.btn} ${b.primary} ${s.tap}`}
              onClick={() => toast.show(t("swSetup.importToast", {
                ready: t("swSetup.importReadyWould",
                  { count: sample.summary.ready }),
                fix: t("swSetup.importNeedFix",
                  { count: sample.summary.errors }) }))}>
              {t("swSetup.importReadyRows")}</button>
          </>
        )}
        columns={[{ key: "n", label: t("swSetup.shPerson"),
          render: (r) => `${r.values.name}` },
        { key: "l", label: t("swSetup.importColLine"),
          render: (r) => t("swSetup.importLineN", { line: r.line }) },
        { key: "s", label: t("swSetup.shResult"), render: (r) => (
          <Status tone={tone(r.status)}>{r.statusText}</Status>) },
        { key: "w", label: t("swSetup.importColLook"),
          render: (r) => r.problems.length === 0
            ? t("swSetup.importNothing")
            : r.problems.map((x) => colName(x.column)).join(", ") }]}
        empty={t("swSetup.importEmpty")} />
      <div className={s.below}>
        <h2 className={s.blockTitle}>{t("swSetup.importFound")}</h2>
        <Card pad="none" variant="flat" informational>
          <ul className={s.list}>
            {fixes.map((r) => (
              <li key={r.line} className={s.item}>
                <span className={s.itemMain}>
                  <span>{t("swSetup.importNameLine",
                    { name: r.values.name ?? "", line: r.line })}</span>
                  {r.problems.map((x) => (
                    <small key={x.column} className={s.wrap}>
                      {x.severity === "error" ? t("swSetup.importFixLabel")
                        : t("swSetup.importCheckLabel")}
                      {mask(x.message)} <span className={s.fix}>
                        {mask(x.fix)}</span>
                    </small>
                  ))}
                </span>
                <Status tone={tone(r.status)}>{r.statusText}</Status>
              </li>
            ))}
          </ul></Card>
        <p className={s.note}>{sample.note}</p>
      </div>
    </div>
  );
}

interface Fact { id: string; topic: string; text: string;
  tone: Tone; download?: { name: string; sheets: () => Sheet[] } }

/** S39: where data lives, what can be exported, what is not claimed. */
export function Location(p: { d: AccessData }) {
  const { d } = p;
  const L = d.location;
  const { state } = useDemo();
  const { t } = useLocale();
  const facts: Fact[] = [
    { id: "demo", topic: t("swSetup.locTopicSite"), text: L.statements[0]!.text,
      tone: "none" },
    { id: "where", topic: t("swSetup.locTopicWhere"),
      text: L.statements[1]!.text,
      tone: "none" },
    { id: "live", topic: t("swSetup.locTopicLive"), text: L.statements[2]!.text,
      tone: "none" },
    { id: "claims", topic: t("swSetup.locTopicClaims"),
      text: L.statements[3]!.text, tone: "none" },
    { id: "roles", topic: t("swSetup.locTopicRoles"),
      text: L.statements[4]!.text, tone: "none" },
    { id: "export-users", topic: t("swSetup.locTopicPeople"),
      text: t("swSetup.locPeopleText", { count: d.users.length }),
      tone: "ok", download: { name: "people-with-access.csv",
        // i18n-ok: sheet name and header of the exported file
        sheets: () => [{ name: "People with access", header: ["Name",
          "E-mail", "Job", "Role", "Second step", "Last sign-in"],
        rows: d.usersCsvRows }] } },
    { id: "export-sample", topic: t("swSetup.locTopicSample"),
      text: t("swSetup.locSampleText", { count: d.sample.rows.length }),
      tone: "ok", download: { name: d.sample.fileName,
        sheets: () => [sheetOfCsv("Import sample", amountsHidden(state)
          ? maskCsvColumns(d.sample.text, ["Basic salary (AED)", "IBAN"])
          : d.sample.text)] } },
    { id: "backup", topic: t("swSetup.locTopicBackup"),
      text: t("swSetup.locBackupText"), tone: "none" },
  ];
  return (
    <FilterList title={t("swSetup.locTitle")}
      lede={t("swSetup.locLede", { region: L.region })}
      rows={facts} rowKey={(f) => f.id}
      columns={[{ key: "t", label: t("swSetup.locColTopic"),
        render: (f) => f.topic },
        { key: "x", label: t("swSetup.locColSay"), render: (f) => (
          <span className={s.wrap}>{f.text}</span>) },
        { key: "a", label: "", end: true, render: (f) =>
          f.download === undefined ? null : (
            <DownloadData filename={f.download.name}
              source={f.download.sheets} />) }]}
      empty={t("swSetup.locEmpty")} />
  );
}
