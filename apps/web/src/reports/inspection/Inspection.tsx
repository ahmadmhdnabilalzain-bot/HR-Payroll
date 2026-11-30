import { hrefOf } from "../../demo/route";
import b from "../../ui/button.module.css";
import { PageHead } from "../../ui/templates";
import type { ViewProps } from "../../views";
import { PrintPdf } from "../../pdf";
import { DownloadData } from "../../ui/DownloadData";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { PackBody, packPdf } from "./Pack";
import { useLivePack } from "./live";
import { useAuditData } from "./load";
import s from "./audit.module.css";

/** X33: one page per month of evidence for an inspector, printable. */
export function Inspection(p: ViewProps) {
  const d = useAuditData();
  const key = d.months.find((m) => m.key === p.rest[1])?.key ??
    d.months.at(-1)!.key;
  const pack = d.packs[key]!;
  const live = useLivePack(pack, key);
  return (
    <div className={s.page}>
      <PageHead title="Inspection pack"
        state={{ word: live.statusText }}
        lede="Evidence for one month: payroll register, sign-offs, salary
          file, exceptions, the audit chain check and policy versions. It
          is not an authority filing."
        actions={(
          <>
            <DownloadDoc doc={() => packPdf(live)} menu={false} />
            <PrintPdf doc={() => packPdf(live)}
              className={`${b.btn} ${b.secondary} ${s.tap}`} />
            <DownloadData label="Download register"
              filename={`payroll-register-${key}`}
              source={() => [{ name: "Payroll register",
                title: `Payroll register, ${pack.title}`,
                header: ["Employee no", "Person", "Gross (AED)",
                  "Net (AED)"],
                rows: live.register.lines.map((l) => [l.number, l.name,
                  { fils: l.gross }, { fils: l.net }]) }]} />
            <a className={`${b.btn} ${b.quiet} ${s.tap}`}
              href={hrefOf("reports", "inspection", "room")}>
              Auditor's view</a>
          </>
        )} />
      <nav aria-label="Month">
        <ul className={s.months}>
          {d.months.map((m) => (
            <li key={m.key}>
              <a className={s.month} href={hrefOf("reports", "inspection",
                m.key)} aria-current={m.key === key ? "page" : undefined}>
                {m.label}</a>
            </li>
          ))}
        </ul>
      </nav>
      <PackBody pack={pack} month={key} />
    </div>
  );
}
