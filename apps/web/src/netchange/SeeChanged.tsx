import { useState } from "react";
import type { PersonRow } from "../demo/data/run-types";
import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import type { T } from "../i18n/t";
import { SignedMoney } from "../payrun/Change";
import { Card } from "../ui/kit";
import { Money } from "../ui/Money";
import { Sheet } from "../ui/templates";
import type { BreakdownLine } from "./breakdown";
import s from "./netchange.module.css";

/** The record a line is kept on, where one has its own page. */
function recordFor(l: BreakdownLine, personId: string, t: T):
  { href: string; label: string } | null {
  if (l.kind === "loan") return { href: hrefOf("pay-run", "loans"),
    label: t("swMisc.netOpenLoans") };
  if (l.kind === "basic") return { href: hrefOf("pay-run", "revisions"),
    label: t("swMisc.netOpenRevisions") };
  if (l.kind === "overtime" || l.kind === "rest-day" ||
    l.kind === "holiday") return { href: hrefOf("people", personId),
    label: t("swMisc.netOpenProfile") };
  return l.side === "earning" ? { href: hrefOf("people", personId),
    label: t("swMisc.netOpenProfile") } : null;
}

/** "See what changed": a pill that opens the plain-English reasons. */
export function SeeChanged(p: { row: PersonRow; month: string }) {
  const [open, setOpen] = useState(false);
  const { t } = useLocale();
  const r = p.row;
  if (r.prevNet === null || r.change === 0n || r.breakdown === null) {
    return null;
  }
  return (
    <>
      <button type="button" className={s.pill} aria-haspopup="dialog"
        onClick={() => setOpen(true)}>
        {t("swMisc.netSee")}
        <span className="visually-hidden">
          {" "}{t("swMisc.netFor", { name: r.name })}</span>
      </button>
      <Sheet open={open} title={t("swMisc.netSheetTitle", { name: r.name })}
        onClose={() => setOpen(false)}>
        <div className={s.body}>
          <p className={s.lead}>
            {t("swMisc.netIs")} <Money value={r.net} size="sm" />{" "}
            {t("swMisc.netAgainst")}{" "}
            <Money value={r.prevNet} size="sm" />{" "}
            {t("swMisc.netInMonth", { month: p.month })}
          </p>
          <Card variant="flat" pad="sm" container>
            <ul className={s.list}>
              {r.breakdown.map((l) => {
                const rec = recordFor(l, r.id, t);
                return (
                  <li key={`${l.kind}${l.words}`} className={s.item}>
                    <span className={s.what}>
                      <strong>{l.words}</strong>
                      <span className={s.sub}>
                        {l.before === 0n ? t("swMisc.netNew")
                          : l.now === 0n ? t("swMisc.netNotPaid")
                            : t(l.side === "earning" ? "swMisc.netWasPaid"
                              : "swMisc.netWasTaken")}
                      </span>
                    </span>
                    <SignedMoney value={l.effect} />
                    {rec !== null && (
                      <a className={s.link} href={rec.href}>{rec.label}</a>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
          <p className={s.sub}>
            {t("swMisc.netTogether")}
          </p>
        </div>
      </Sheet>
    </>
  );
}
