import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { FilterList, Guide, PageFoot, PageHead } from "../ui/templates";
import { canRetry } from "./model";
import type { ReaderRunRec } from "./state";
import { useReader } from "./useReader";
import { atText, statusWord } from "./words";
import s from "./readersync.module.css";

/**
 * `#/readers/runs`: the sync log, newest first. Each run is a link to
 * its record (figures explained, errors listed); a failed run no one
 * has tried again has a Retry.
 */
export function Runs() {
  const { t } = useLocale();
  const { state } = useDemo();
  const r = useReader();
  const rows = [...state.readerRuns].reverse();
  const back = { label: t("readersync.title"), href: hrefOf("readers") };
  if (rows.length === 0) {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <PageHead title={t("readersync.runsTitle")}
          lede={t("readersync.runsLede")} back={back} />
        <Guide title={t("readersync.runsEmpty")}
          why={t("readersync.runsEmptyWhy")}
          steps={[t("readersync.runsS1"), t("readersync.runsS2"),
            t("readersync.runsS3")]}
          way={back} />
        <PageFoot />
      </section>
    );
  }
  const num = (n: number) => String(n);
  return (
    <FilterList<ReaderRunRec> title={t("readersync.runsTitle")}
      lede={t("readersync.runsLede")} back={back}
      meta={<p className={s.muted}>{t("readersync.demoNote")}</p>}
      rows={rows} rowKey={(x) => x.id}
      searchText={(x) => `${x.id} ${x.deviceCode} ${x.connector}`}
      rowHref={(x) => hrefOf("readers", "runs", x.id)}
      rowActions={(x) => r.act && canRetry(x) ? (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => r.retry(x)}>{t("readersync.retry")}</button>)
        : null}
      segments={[
        { id: "all", label: t("readersync.segAll"), match: () => true },
        { id: "failed", label: t("readersync.segFailed"),
          match: (x) => x.status === "failed" },
        { id: "errors", label: t("readersync.segErrors"),
          match: (x) => x.errors.length > 0 },
      ]}
      columns={[
        { key: "r", label: t("readersync.colRun"), render: (x) => x.id },
        { key: "u", label: t("readersync.colUntil"),
          render: (x) => atText(x.until, t) },
        { key: "s", label: t("readersync.colStatus"),
          render: (x) => statusWord(x, t) },
        { key: "m", label: t("readersync.colMatched"), end: true,
          render: (x) => num(x.matched) },
        { key: "n", label: t("readersync.colUnmatched"), end: true,
          render: (x) => num(x.unmatched) },
        { key: "d", label: t("readersync.colDuplicates"), end: true,
          render: (x) => num(x.duplicates) },
        { key: "e", label: t("readersync.colErrors"), end: true,
          render: (x) => num(x.errors.length) },
      ]}
      empty={t("readersync.runsEmpty")} />
  );
}
