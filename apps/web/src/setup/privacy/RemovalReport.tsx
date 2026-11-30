import { useState } from "react";
import { fils, type ReportLine } from "@payroll/engine";
import { useLocale } from "../../i18n/LocaleProvider";
import { formatDate } from "../../i18n/format";
import l from "../../ledger/ledger.module.css";
import b from "../../ui/button.module.css";
import { Drawer } from "../../ui/Drawer";
import { useMaskText } from "../../ui/mask";
import { Money } from "../../ui/Money";
import type { RemovalView } from "./removal-view";
import { useSay, type Say, type WordKey } from "./removal-words";
import s from "./privacy.module.css";

const lineWhat = (say: Say, x: ReportLine): string => {
  const many = ["pay", "legal", "audit"].includes(x.what);
  return say(`f.${x.what}` as WordKey, many ? { n: x.count } : {});
};

/**
 * What removal changes and keeps, line by line, with the kept pay
 * totals (masked for IT and under Hide amounts) and a drawer that shows
 * how they are worked out. After removal, the person's audit entries
 * are listed with the pseudonym.
 */
export function RemovalReport(p: { view: RemovalView; done: boolean }) {
  const say = useSay();
  const { lang } = useLocale();
  const mask = useMaskText();
  const [open, setOpen] = useState(false);
  const { report, record } = p.view;
  const date = (iso: string): string => formatDate(iso, lang);
  return (
    <>
      <section className={l.card}>
        <h2 className={l.h2}>{say(p.done ? "q.report" : "q.preview")}</h2>
        <ul className={l.list} aria-label={say("q.data")}>
          {report.lines.map((x) => (
            <li key={x.what} className={l.item}>
              <span className={l.itemMain}>{lineWhat(say, x)}
                <small className={s.small}>{say(`w.${x.why}`)}</small>
              </span>
              <span>{say(`h.${x.handling}`)}
                {x.until !== undefined && (
                  <small className={s.small}>{say("q.until",
                    { date: date(x.until) })}</small>)}</span>
            </li>))}
        </ul>
        <ul className={l.list}>
          <li className={l.item}>
            <span>{say("q.keptGross")}</span>
            <Money value={fils(BigInt(report.keptGrossFils))} />
          </li>
          <li className={l.item}>
            <span>{say("q.keptNet")}</span>
            <Money value={fils(BigInt(report.keptNetFils))} />
          </li>
        </ul>
        <div className={l.acts}>
          <button type="button" className={`${b.btn} ${b.quiet} ${s.tap}`}
            onClick={() => setOpen(true)}>{say("q.explain")}</button>
        </div>
      </section>
      {p.done && (
        <section className={l.card}>
          <h2 className={l.h2}>{say("q.audit")}</h2>
          {record.audit.length === 0 ? (
            <p className={l.note}>{say("q.noAudit")}</p>) : (
            <ul className={l.list}>
              {record.audit.map((a) => (
                <li key={a.id} className={l.item}>
                  <span className={l.itemMain}>{mask(a.summary)}
                    <small className={s.small}>{a.at.slice(0, 10)}</small>
                  </span>
                </li>))}
            </ul>)}
        </section>
      )}
      <Drawer open={open} onClose={() => setOpen(false)}
        title={say("q.explain")}
        lede={say("q.explainLede", { pseudonym: p.view.shown })}>
        <ul className={l.list}>
          {record.pay.map((x) => (
            <li key={x.id} className={l.item}>
              <span className={l.itemMain}>{date(x.on)}
                <small className={s.small}>{say("q.keptGross")}:{" "}
                  <Money value={fils(BigInt(x.grossFils))} size="sm" />
                </small></span>
              <Money value={fils(BigInt(x.netFils))} />
            </li>))}
          <li className={l.item}>
            <span>{say("q.keptNet")}</span>
            <Money value={fils(BigInt(report.keptNetFils))} />
          </li>
        </ul>
      </Drawer>
    </>
  );
}
