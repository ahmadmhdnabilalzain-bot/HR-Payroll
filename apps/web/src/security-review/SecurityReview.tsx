import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { DownloadData } from "../ui/DownloadData";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { FilterList, PageHead } from "../ui/templates";
import { useOptionalToast } from "../ui/Toast";
import {
  countByStatus, DISCLAIMER, ROWS, STATUS_LABEL, STATUSES, type ReviewRow,
} from "./data";
import { WORDS } from "./words";
import s from "./security-review.module.css";
import tpl from "../ui/templates/templates.module.css";

const listHref = (): string => hrefOf("security-review", "list");

function useWords() {
  const { lang } = useLocale();
  return { lang, w: (k: keyof typeof WORDS): string => WORDS[k][lang] };
}

/** `#/security-review`: counts by status and the plain disclaimer. */
function Summary() {
  const { lang, w } = useWords();
  const counts = countByStatus();
  return (
    <div className={`${tpl.page} ${s.page}`}>
      <PageHead title={w("title")} lede={w("lede")} />
      <Card variant="tinted" tone="info" informational pad="md"
        className={s.disclaimer}>
        <p role="note" className={s.note}>{DISCLAIMER[lang]}</p>
      </Card>
      <p className={s.who}>{w("who")}</p>
      <Card as="section" labelledBy="sr-counts" pad="md" informational
        className={s.block}>
        <SectionHeader level={2} id="sr-counts" title={w("countsTitle")} />
        <ul className={s.counts}>
          {STATUSES.map((st) => (
            <li key={st} data-status={st}>
              <StatTile flat label={STATUS_LABEL[st][lang]}
                value={counts[st]} />
            </li>
          ))}
        </ul>
      </Card>
      <a className={`${b.btn} ${b.secondary} ${s.tap}`} href={listHref()}>
        {w("open")}
      </a>
    </div>
  );
}

function Evidence(p: { row: ReviewRow }) {
  const { w } = useWords();
  if (p.row.evidence.length === 0) return <span>{w("none")}</span>;
  return (
    <ul className={s.paths}>
      {p.row.evidence.map((e) => <li key={e}><code>{e}</code></li>)}
    </ul>
  );
}

/** `#/security-review/list`: every row, filtered by status. */
function Detail() {
  const { lang, w } = useWords();
  const toast = useOptionalToast();
  const [, bump] = useState(0);
  const copy = (r: ReviewRow): void => {
    const text = r.evidence.join("\n");
    const done = (ok: boolean): void => {
      toast?.show(ok ? w("copied") : w("noCopy"));
      bump((n) => n + 1);
    };
    try {
      void navigator.clipboard.writeText(text).then(() => done(true),
        () => done(false));
    } catch {
      done(false);
    }
  };
  // i18n-ok: the spreadsheet tab name, a file label
  const source = () => [{ name: "Mapping", title: w("listTitle"),
    subtitle: DISCLAIMER[lang],
    header: [w("area"), w("does"), w("evidence"), w("status")],
    rows: ROWS.map((r) => [r.area[lang], r.does[lang],
      r.evidence.join("; "), STATUS_LABEL[r.status][lang]]) }];
  return (
    <FilterList title={w("listTitle")} lede={DISCLAIMER[lang]}
      back={{ label: w("back"), href: hrefOf("security-review") }}
      rows={[...ROWS]} rowKey={(r) => r.id}
      searchPlaceholder={w("search")}
      searchText={(r) => `${r.area[lang]} ${r.does[lang]} ` +
        r.evidence.join(" ")}
      segments={[{ id: "all", label: w("all"), match: () => true },
        ...STATUSES.map((st) => ({ id: st, label: STATUS_LABEL[st][lang],
          match: (r: ReviewRow) => r.status === st }))]}
      columns={[
        { key: "a", label: w("area"), render: (r) => r.area[lang] },
        { key: "d", label: w("does"), render: (r) => r.does[lang] },
        { key: "e", label: w("evidence"),
          render: (r) => <Evidence row={r} /> },
        { key: "s", label: w("status"), end: true,
          render: (r) => STATUS_LABEL[r.status][lang] },
      ]}
      rowActions={(r) => r.evidence.length === 0 ? null : (
        <button type="button" className={`${b.btn} ${b.secondary} ${s.tap}`}
          aria-label={`${w("copy")}: ${r.area[lang]}`}
          onClick={() => copy(r)}>{w("copy")}</button>)}
      actions={<DownloadData source={source}
        filename={w("file")} label={w("download")} />}
      empty={w("empty")} />
  );
}

const READERS = ["hr", "gm", "it"];

export function SecurityReview(p: { rest: string[] }) {
  const { state } = useDemo();
  const { lang } = useLocale();
  if (!READERS.includes(state.role)) {
    return <p className={s.who}>{WORDS.outside[lang]}</p>;
  }
  return p.rest[0] === "list" ? <Detail /> : <Summary />;
}
