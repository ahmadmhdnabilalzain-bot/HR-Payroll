import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import { Card, SectionHeader } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import { canOpen, type IpPage } from "./access";
import { Basis, ipHref, NotAvailable, PAGE_TITLE } from "./parts";
import { useIp } from "./store";
import s from "./ip.module.css";

const JOBS: readonly [Exclude<IpPage, "finding">, MessageKey][] = [
  ["liability", "swIntelPay.hubJobLiability"],
  ["wps", "swIntelPay.hubJobWps"],
  ["holdback", "swIntelPay.hubJobHoldback"],
  ["recurring", "swIntelPay.hubJobRecurring"],
  ["slider", "swIntelPay.hubJobSlider"],
  ["lattice", "swIntelPay.hubJobLattice"],
  ["dependants", "swIntelPay.hubJobDependants"],
  ["travel", "swIntelPay.hubJobTravel"],
  ["settings", "swIntelPay.hubJobSettings"],
];

/** `#/intel-pay`: the pages this person may open. */
export function Hub() {
  const { viewer } = useIp();
  const { t } = useLocale();
  const mine = JOBS.filter(([p]) => canOpen(viewer, p));
  if (mine.length === 0) return <NotAvailable />;
  return (
    <section className={s.page} aria-labelledby="ip-hub">
      <PageHead id="ip-hub" title={t("swIntelPay.hubTitle")}
        lede={t("swIntelPay.hubLede")} />
      <ul className={s.cards}>
        {mine.map(([p, text]) => (
          <Card variant="flat" key={p} as="li" pad="md" container>
            <SectionHeader level={2} title={(
              <a href={ipHref(p)}>{t(PAGE_TITLE[p])}</a>)} />
            <p className={s.muted}>{t(text)}</p>
          </Card>))}
      </ul>
      <Basis>{t("swIntelPay.hubBasis")}</Basis>
    </section>
  );
}
