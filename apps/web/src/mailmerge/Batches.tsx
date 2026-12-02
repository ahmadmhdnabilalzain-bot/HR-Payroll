import { askById, askHref } from "../asks/model";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Unavailable } from "./Unavailable";
import { Card, SectionHeader } from "../ui/kit";
import { Guide, PageFoot, PageHead } from "../ui/templates";
import t0 from "../ui/templates/templates.module.css";
import { reasonText } from "./ReasonText";
import type { Batch } from "./state";
import s from "../asks/asks.module.css";
import m from "./mailmerge.module.css";

const counts = (b: Batch): { made: number; failed: number } => {
  const made = b.rows.filter((r) => r.askId !== null).length;
  return { made, failed: b.rows.length - made };
};

/** `#/mailmerge/batches`: every batch, newest first. */
export function BatchList() {
  const { state } = useDemo();
  const { t } = useLocale();
  return (
    <div className={t0.page}>
      <PageHead title={t("mailmerge.batches")}
        back={{ label: t("mailmerge.back"), href: hrefOf("mailmerge") }} />
      {state.mmBatches.length === 0 ? (
        <Guide title={t("mailmerge.batchesGt")}
          why={t("mailmerge.batchesGw")}
          steps={[t("mailmerge.batchesS1"), t("mailmerge.batchesS2"),
            t("mailmerge.batchesS3")]}
          way={{ label: t("mailmerge.batchesOpen"),
            href: hrefOf("mailmerge") }} />
      ) : (
        <ul className={m.cards}>
          {state.mmBatches.map((x) => (
            <li key={x.id} data-batch={x.id}>
              <Card href={hrefOf("mailmerge", "batch", x.id)} pad="md">
                <span className={m.stack}>
                  <span className={m.cardName}>
                    {t("mailmerge.batchTitle", { n: x.seq })}</span>
                  <span>{t("mailmerge.batchLine", { name: x.templateName,
                    ...counts(x) })}</span>
                </span>
              </Card>
            </li>))}
        </ul>)}
      <PageFoot />
    </div>
  );
}

/** `#/mailmerge/batch/<id>`: who got a letter, who did not, and why. */
export function BatchPage(p: { id: string }) {
  const { data, state } = useDemo();
  const { t, lang } = useLocale();
  const b = state.mmBatches.find((x) => x.id === p.id);
  if (b === undefined) {
    return <Unavailable back={{ label: t("mailmerge.batches"),
      href: hrefOf("mailmerge", "batches") }} />;
  }
  const c = counts(b);
  return (
    <div className={t0.page}>
      <PageHead title={t("mailmerge.batchTitle", { n: b.seq })}
        lede={t("mailmerge.batchLede", { template: b.templateName,
          on: formatDate(b.on, lang) })}
        back={{ label: t("mailmerge.batches"),
          href: hrefOf("mailmerge", "batches") }} />
      <p role="status" data-batch-counts="">
        {t("mailmerge.made")}: {c.made}. {t("mailmerge.notMade")}: {c.failed}.
      </p>
      <Card as="section" labelledBy="batch-rows" pad="md" container>
        <div className={m.stack}>
          <SectionHeader id="batch-rows" level={3}
            title={t("mailmerge.result")} />
          <div className={m.scroll} role="region" tabIndex={0}
            aria-label={t("mailmerge.result")}>
            <table className={m.table} aria-label={t("mailmerge.result")}>
              <thead><tr><th>{t("mailmerge.person")}</th>
                <th>{t("mailmerge.result")}</th>
                <th>{t("mailmerge.letter")}</th></tr></thead>
              <tbody>
                {b.rows.map((r) => {
                  const ask = r.askId === null ? null
                    : askById(state, r.askId);
                  return (
                    <tr key={r.employeeId} data-row={r.employeeId}
                      data-made={r.askId !== null}>
                      <td>{r.name}</td>
                      <td>{r.reason === null ? t("mailmerge.made")
                        : `${t("mailmerge.notMade")}: ${reasonText(r.reason,
                          t, lang)}`}</td>
                      <td>{ask === null ? "" : (
                        <a href={askHref(data, state, ask)}>
                          {t("mailmerge.openLetter")}</a>)}</td>
                    </tr>);
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Card>
      <details>
        <summary>{t("mailmerge.counts")}</summary>
        <p className={s.muted}>{t("mailmerge.countsText")}</p>
      </details>
      <PageFoot />
    </div>
  );
}
