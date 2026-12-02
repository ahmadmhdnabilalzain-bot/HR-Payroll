import { useId, type ReactNode } from "react";
import type { PdfDoc } from "../../pdf";
import { useLocale } from "../../i18n/LocaleProvider";
import type { T } from "../../i18n/t";
import { fils } from "@payroll/engine";
import { Money } from "../../ui/Money";
import { Empty as Nothing } from "../../ui/templates";
import type { AuditData } from "./data";
import { useLivePack } from "./live";
import { useMaskText } from "../../ui/mask";
import s from "./audit.module.css";
import { SalaryFile, salaryFile } from "../../tenant/say";
import { Card, SectionHeader, StatTile } from "../../ui/kit";

/**
 * One month of evidence, all on one page so it prints as one PDF. It
 * says on the page, and on the printout, that it is not an authority
 * filing. Read only: nothing here can be changed.
 */
/**
 * One named region. The card is the only landmark and is named by its
 * own heading; a second wrapper with the same name would be a duplicate
 * landmark (axe landmark-unique).
 */
function Section(p: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <Card as="section" pad="md" labelledBy={id} className={s.card}
      informational>
      <SectionHeader level={2} id={id} title={p.title} />
      <div className={s.cardBody}>{p.children}</div>
    </Card>
  );
}

const Empty = (p: { children: string }) => (
  <Nothing compact title={p.children} />
);

const AMOUNT = /(AED\s?\d{1,3}(?:,\d{3})*\.\d{2})/;

/** A masked sentence with each "AED 1,180.00" drawn through Money, so
 * it is tabular and (when hidden, the text is already masked). */
function WithMoney(p: { text: string }) {
  return (
    <>{p.text.split(AMOUNT).map((part, i) => i % 2 === 0 ? part : (
      <Money key={i} size="sm" tween={false} value={fils(BigInt(
        part.replace(/\D/g, "")))} />))}</>
  );
}

type InspectionPack = AuditData["packs"][string];

export function PackBody(p: { pack: InspectionPack; month: string }) {
  const { t } = useLocale();
  const pack = useLivePack(p.pack, p.month);
  // Amounts in the sentences follow "Hide amounts" like <Money/>.
  const mask = useMaskText();
  const r = pack.register;
  const chain = t("swReports.pkChain", { on: pack.chain.headOn,
    fp: "\u0001" }).split("\u0001");
  return (
    <article className={s.pack} aria-label={pack.title}>
      <header className={s.packHead}>
        <h2 className={s.packTitle}>{pack.title}</h2>
        <Card as="div" variant="tinted" tone="info" pad="sm"
          informational>
          <p className={s.banner} role="note">{pack.note}</p>
        </Card>
      </header>
      <Section title={t("swReports.pkRegister")}>
        <div className={s.figures}>
          <StatTile flat label={t("swReports.shStatus")}
            value={pack.statusText} />
          <StatTile flat label={t("swReports.pkPeoplePaid")}
            value={r.display.headcount} />
          <StatTile flat label={t("swReports.pkGrossPay")}
            value={<Money value={r.gross} />} />
          <StatTile flat label={t("swReports.pkDeductions")}
            value={<Money value={r.deductions} />} />
          <StatTile flat label={t("swReports.pkNetPay")}
            value={<Money value={r.net} />} />
        </div>
        <div className={s.scroll} tabIndex={0} role="region"
          aria-label={t("swReports.pkRegisterAria",
            { title: pack.title })}>
          <table className={s.table}>
            <caption className="visually-hidden">
              {t("swReports.pkRegisterAria", { title: pack.title })}
            </caption>
            <thead>
              <tr><th scope="col">{t("swReports.shPerson")}</th>
                <th scope="col" className={s.num}>
                  {t("swReports.shGross")}</th>
                <th scope="col" className={s.num}>
                  {t("swReports.shNet")}</th></tr>
            </thead>
            <tbody>
              {r.lines.map((l) => (
                <tr key={l.number}>
                  <td>{l.name}<br /><span className={s.sub}>{l.number}</span>
                  </td>
                  <td className={s.num}><Money value={l.gross} size="sm"
                    tween={false} /></td>
                  <td className={s.num}><Money value={l.net} size="sm"
                    tween={false} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      <Section title={t("swReports.pkSignOffs")}>
        {pack.signOffs.length === 0
          ? <Empty>{t("swReports.pkNoSignOffs")}</Empty> : (
            <ul className={s.panel}>
              {pack.signOffs.map((x) => (
                <li key={x.id} className={s.row}>
                  <span className={s.main}>
                    <span>{x.kindText}:{" "}
                      <WithMoney text={mask(x.subject)} /></span>
                    <small className={s.sub}>{x.askedOn === ""
                      ? t("swReports.pkAskedBy", { who: x.askedBy })
                      : t("swReports.pkAskedByOn",
                        { who: x.askedBy, on: x.askedOn })}</small>
                  </span>
                  <span className={s.end}>
                    {x.decidedOn === "Not yet"
                      ? t("swReports.soWaitingFor", { decider: x.decider })
                      : t("swReports.pkDecided", { outcome: x.outcomeText,
                        decider: x.decider, on: x.decidedOn })}
                  </span>
                </li>
              ))}
            </ul>)}
      </Section>
      <Section title={t("swReports.pkFileRegister",
        { SalaryFile: SalaryFile() })}>
        {pack.files.length === 0
          ? <Empty>{t("swReports.pkNoFile",
            { salaryFile: salaryFile() })}</Empty>
          : (
            <ul className={s.panel}>
              {pack.files.map((f) => (
                <li key={f.id} className={s.row}>
                  <span className={s.main}>
                    <span>{mask(f.what)}</span>
                    <small className={`${s.sub} ${s.mono}`} dir="ltr">
                      {f.name}</small>
                  </span>
                  <span className={s.end}>{f.who}, {f.when}</span>
                </li>
              ))}
            </ul>)}
      </Section>
      <Section title={t("swReports.pkExceptions")}>
        {pack.exceptions.length === 0
          ? <Empty>{t("swReports.pkNoExceptions")}</Empty> : (
            <ul className={s.panel}>
              {pack.exceptions.map((x) => (
                <li key={x.id} className={s.row}>
                  <span className={s.main}>
                    <span>{mask(x.title)}</span>
                    <small className={s.sub}>{mask(x.reason)}</small>
                  </span>
                  <span className={s.end}>{x.severityText}. {mask(x.statusText)}
                  </span>
                </li>
              ))}
            </ul>)}
      </Section>
      <Section title={t("swReports.shChain")}>
        <p className={s.empty} role="status">{pack.chain.text}</p>
        <p className={s.sub}>{chain[0]}<span className={s.mono} dir="ltr">
          {pack.chain.headShort}</span>{chain[1]}</p>
      </Section>
      <Section title={t("swReports.pkPolicies")}>
        <ul className={s.panel}>
          {pack.policies.map((x) => (
            <li key={x.id} className={s.row}>
              <span className={s.main}>
                <span>{x.name}</span>
                <small className={s.sub}>
                  {t("swReports.pkKeptBy", { owner: x.owner })}</small>
              </span>
              <span className={s.end}>{t("swReports.pkVersionFrom",
                { version: x.version, from: x.inForceFrom })}</span>
            </li>
          ))}
        </ul>
      </Section>
      <p className={s.sub}>{pack.note}</p>
    </article>
  );
}

/** The same month of evidence as a PDF, from the same live pack. */
export function packPdf(pack: InspectionPack, t: T): PdfDoc {
  const r = pack.register;
  const decision = (x: InspectionPack["signOffs"][number]): string =>
    x.decidedOn === "Not yet"
      ? t("swReports.soWaitingFor", { decider: x.decider })
      : t("swReports.pkDecided", { outcome: x.outcomeText,
        decider: x.decider, on: x.decidedOn });
  return {
    kind: "report", title: t("swReports.pkPdfTitle", { title: pack.title }),
    subtitle: pack.note,
    sections: [
      { heading: t("swReports.pkRegister"), kvs: [
        [t("swReports.shStatus"), pack.statusText],
        [t("swReports.pkPeoplePaid"), r.display.headcount],
        [t("swReports.pkGrossPay"), { fils: r.gross }],
        [t("swReports.pkDeductions"), { fils: r.deductions }],
        [t("swReports.pkNetPay"), { fils: r.net }]],
      table: { columns: [t("swReports.shPerson"),
        t("swReports.pkColEmployeeNo"), t("swReports.shGross"),
        t("swReports.shNet")],
        rows: r.lines.map((l) => [l.name, l.number, { fils: l.gross },
          { fils: l.net }]) } },
      { heading: t("swReports.pkSignOffs"), ...(pack.signOffs.length
        === 0 ? { paragraphs: [t("swReports.pkNoSignOffs")] }
        : { table: { columns: [t("swReports.pkColWhat"),
          t("swReports.soColAskedBy"), t("swReports.pkColDecision")],
          rows: pack.signOffs.map((x) => [`${x.kindText}: ${x.subject}`,
            x.askedOn === "" ? x.askedBy : `${x.askedBy}, ${x.askedOn}`,
            decision(x)]) } }) },
      { heading: t("swReports.pkFileRegister",
        { SalaryFile: SalaryFile() }), ...(pack.files.length === 0
        ? { paragraphs: [t("swReports.pkNoFile",
          { salaryFile: salaryFile() })] }
        : { table: { columns: [t("swReports.pkColFile"),
          t("swReports.pkColName"), t("swReports.pkColByWhen")],
          rows: pack.files.map((f) => [f.what, f.name,
            `${f.who}, ${f.when}`]) } }) },
      { heading: t("swReports.pkExceptions"), ...(pack.exceptions
        .length === 0 ? { paragraphs: [t("swReports.pkNoExceptions")] }
        : { table: { columns: [t("swReports.pkColException"),
          t("swReports.pkColReason"), t("swReports.shStatus")],
        rows: pack.exceptions.map((x) => [x.title, x.reason,
          `${x.severityText}. ${x.statusText}`]) } }) },
      { heading: t("swReports.shChain"), paragraphs: [pack.chain.text,
        t("swReports.pkChainPdf", { on: pack.chain.headOn,
          fp: pack.chain.headShort })] },
      { heading: t("swReports.pkPolicies"), table: { columns: [
        t("swReports.pkColPolicy"), t("swReports.pkColKeptBy"),
        t("swReports.pkColVersion")], rows: pack.policies.map((x) => [
        x.name, x.owner, t("swReports.pkVersionFrom",
          { version: x.version, from: x.inForceFrom })]) } },
    ],
  };
}
