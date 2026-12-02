import type { CSSProperties, ReactNode } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import { Card } from "../../ui/kit";
import type { VariableSource } from "./source";
import v from "./variable.module.css";

type Tier = VariableSource["commission"]["tiers"][number];

/** The scale's top, in percent of target, unless a result goes past. */
const SCALE_MIN = 140;

const css = (o: Record<string, string | number>): CSSProperties =>
  o as CSSProperties;

/**
 * Attainment against the tier bands: one segment a band (as wide as
 * the band), grey filled up to the result, and an ink marker at it.
 * Both move by transform only. `figure` is the result, which the
 * caller may make explainable.
 */
export function AttainmentMeter(p: { tiers: readonly Tier[];
  attainmentBps: bigint; figure: ReactNode; attainmentText: string }) {
  const { t } = useLocale();
  const at = Number(p.attainmentBps) / 100;
  const top = Math.max(SCALE_MIN, Math.ceil((at + 5) / 10) * 10);
  const hit = p.tiers.find((x) => p.attainmentBps >= x.fromBps &&
    (x.toBps === null || p.attainmentBps < x.toBps));
  const edge = (x: Tier): number => x.toBps === null ? top
    : Number(x.toBps) / 100;
  const ticks = p.tiers.filter((x) => x.fromBps > 0n)
    .map((x) => Number(x.fromBps) / 100);
  const said = hit === undefined
    ? t("swPay.metSaid", { att: p.attainmentText })
    : t("swPay.metSaidBand", { att: p.attainmentText, label: hit.label,
      rate: hit.rateText });
  return (
    <Card variant="flat" pad="none">
      <section className={v.meter} aria-label={t("swPay.metAttain")}>
        <div className={v.meterHead}>
          <span>{t("swPay.metAttain")}</span>
          <span className={v.meterValue}>{p.figure}</span>
        </div>
        <div className={v.track} role="img" aria-label={said}>
          {p.tiers.map((x) => {
            const from = Number(x.fromBps) / 100;
            const span = edge(x) - from;
            const f = Math.min(1, Math.max(0, (at - from) / span));
            return (
              <span key={x.id} className={v.seg}
                style={css({ "--span": span, "--f": f })}>
                <span className={v.fill} />
              </span>
            );
          })}
          <span className={v.rail}>
            <span className={v.marker}
              style={css({ "--at": `${(at / top) * 100}%` })} />
          </span>
        </div>
        <div className={v.ticks} aria-hidden="true">
          {ticks.map((n) => (
            <span key={n} style={css({ "--p": `${(n / top) * 100}%` })}>
              {n}%</span>
          ))}
        </div>
        <p className={v.meterNote}>
          {hit === undefined ? "" : t("swPay.metNote",
            { label: hit.label, rate: hit.rateText })}</p>
      </section>
    </Card>
  );
}

/** What is selected for payout, against everyone eligible. */
export function PayoutMeter(p: { selected: bigint; eligible: bigint;
  figure: ReactNode; text: string }) {
  const { t } = useLocale();
  const f = p.eligible === 0n ? 0
    : Math.min(1, Number(p.selected) / Number(p.eligible));
  return (
    <Card variant="flat" pad="none">
      <section className={v.meter} aria-label={t("swPay.metPayout")}>
        <div className={v.meterHead}>
          <span>{t("swPay.metSelected")}</span>
          <span className={v.meterValue}>{p.figure}</span>
        </div>
        <div className={`${v.track} ${v.ink}`} role="img" aria-label={p.text}>
          <span className={v.seg} style={css({ "--span": 1, "--f": f })}>
            <span className={v.fill} />
          </span>
        </div>
        <p className={v.meterNote}>{p.text}</p>
      </section>
    </Card>
  );
}
