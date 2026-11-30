import { useState } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { createT, type T } from "../i18n/t";
import b from "../ui/button.module.css";
import p from "./policies/policies.module.css";

/** The steps of a walkthrough: open the page, then the card's own
 * steps, then a look at the result. 3 to 6 steps, all in words. */
export function walkSteps(steps: readonly string[],
  t: T = createT("en")): string[] {
  return [t("swProMeDocs.walkOpenPage"), ...steps,
    t("swProMeDocs.walkCheck")];
}

/**
 * "Walkthrough: 90 seconds": a step-by-step tour of one help card,
 * read at your own pace. It is a guided list, not a video: the step you
 * are on is outlined, and Next and Back move it. The page opens from
 * the card's own link.
 */
export function Walkthrough(p2: { title: string; steps: readonly string[];
  href: string; go: string }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const steps = walkSteps(p2.steps, t);
  const last = steps.length - 1;
  if (!open) {
    return (
      <button type="button" className={`${b.btn} ${b.secondary}`}
        aria-expanded="false" aria-label={t("swProMeDocs.walkBtnAria",
          { title: p2.title })}
        onClick={() => { setAt(0); setOpen(true); }}>
        {t("swProMeDocs.walkBtn")}</button>
    );
  }
  return (
    <div className={p.tour} role="group"
      aria-label={t("swProMeDocs.walkGroupAria", { title: p2.title })}>
      <p role="status" style={{ margin: 0 }}>
        <strong>{t("swProMeDocs.walkStep", { n: at + 1,
          total: steps.length })}</strong>
      </p>
      <div className={p.tourBar} aria-hidden="true">
        <span style={{ inlineSize: `${String(((at + 1) / steps.length) *
          100)}%` }} />
      </div>
      <ol className={p.tourSteps}>
        {steps.map((x, i) => (
          <li key={x} aria-current={i === at ? "step" : undefined}>{x}</li>
        ))}
      </ol>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-3)",
        alignItems: "center" }}>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          disabled={at === 0} onClick={() => setAt(at - 1)}>
          {t("swProMeDocs.meBack")}</button>
        {at < last ? (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => setAt(at + 1)}>
            {t("swProMeDocs.meNext")}</button>
        ) : (
          <a className={`${b.btn} ${b.primary}`} href={p2.href}>{p2.go}</a>
        )}
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => setOpen(false)}>
          {t("swProMeDocs.meClose")}</button>
      </div>
    </div>
  );
}
