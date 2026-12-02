import { useMemo } from "react";
import {
  diffVersions,
  rollbackTo,
  verifyHistory,
  type ConfigVersion,
} from "@payroll/tenant";
import { useDemo } from "../demo/state";
import { hrefOf } from "../demo/route";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { FilterList, KeyValues, PageHead } from "../ui/templates";
import type { ViewProps } from "../kernel/ui";
import { C, say } from "./copy";
import { plain } from "./plain";
import { seedHistory } from "./seed";
import s from "./config-versions.module.css";

const base = (...r: string[]): string => hrefOf("config-versions", ...r);
const prefix = (v: ConfigVersion): string => v.hash.slice(0, 10);

function useHistory() {
  const { data, state } = useDemo();
  const name = (r: "hr" | "gm"): string =>
    data.people.person(personFor(data, r))?.name.en ?? r;
  const hr = name("hr");
  const gm = name("gm");
  const history = useMemo(() => seedHistory(hr, gm), [hr, gm]);
  return { history, role: state.role, asOf: data.people.asOf };
}

/**
 * `#/config-versions`: the list of versions of the company's settings.
 * `#/config-versions/<n>`: one version, what changed from the one
 * before (or from the current one with `?` free links), and whether
 * going back to it would be allowed. Read only: HR, the General
 * manager and the IT manager.
 */
export function ConfigVersionsView(p: ViewProps) {
  const { history, role } = useHistory();
  const { lang } = useLocale();
  if (role !== "hr" && role !== "gm" && role !== "it") {
    return (
      <div className={s.page}>
        <PageHead title={say(C.title, lang)} lede={say(C.outside, lang)} />
      </div>
    );
  }
  const head = history[history.length - 1]!;
  const problems = verifyHistory(history);
  const n = Number(p.rest[0]);
  const one = history.find((v) => v.number === n);
  if (one === undefined) {
    return (
      <FilterList title={say(C.title, lang)}
        lede={`${say(C.lede, lang)} ${say(C.chainNote, lang)} ${
          problems.length === 0 ? say(C.chainOk, lang,
            { n: history.length }) : say(C.chainBad, lang,
            { why: problems.join(" ") })}`}
        rows={[...history].reverse()} rowKey={(v) => String(v.number)}
        searchText={(v) => `${v.number} ${v.who} ${v.reason}`}
        rowHref={(v) => base(String(v.number))}
        columns={[
          { key: "n", label: say(C.version, lang), render: (v) =>
            `${v.number}${v.number === head.number ? ` (${say(C.current,
              lang)})` : ""}` },
          { key: "w", label: say(C.when, lang),
            render: (v) => formatDate(v.when, lang) },
          { key: "h", label: say(C.who, lang), render: (v) => v.who },
          { key: "r", label: say(C.reason, lang), render: (v) =>
            v.kind === "rollback" ? say(C.restores, lang,
              { n: v.restoredFrom ?? 0 }) + `. ${v.reason}` : v.reason },
          { key: "x", label: say(C.hash, lang), end: true,
            render: (v) => <code>{prefix(v)}</code> },
        ]}
        empty="-" />
    );
  }
  const before = history.find((v) => v.number === one.number - 1);
  const from = before ?? null;
  const d = from === null ? null : diffVersions(from, one);
  const toHead = one.number === head.number ? null : diffVersions(one, head);
  const rb = one.number === head.number ? null
    : rollbackTo(history, one.number, "-", "-", "-");
  return (
    <div className={s.page}>
      <PageHead title={`${say(C.version, lang)} ${one.number}`}
        lede={one.reason} back={{ label: say(C.back, lang),
          href: base() }} />
      <Card informational>
        <KeyValues items={[
          { label: say(C.when, lang), value: formatDate(one.when, lang) },
          { label: say(C.who, lang), value: one.who },
          { label: say(C.hash, lang), value: <code>{prefix(one)}</code> },
        ]} />
      </Card>
      <Card as="section" labelledBy="cv-changes" informational>
        <SectionHeader level={2} id="cv-changes" title={d === null
          ? say(C.first, lang) : say(C.changes, lang,
            { a: d.from, b: d.to })} />
        {d !== null && (d.changes.length === 0
          ? <p>{say(C.none, lang)}</p>
          : <ul>{d.changes.map((c) => <li key={c.path}>
            {plain(c, lang)}</li>)}</ul>)}
      </Card>
      {toHead !== null && (
        <Card as="section" labelledBy="cv-head" informational>
          <SectionHeader level={2} id="cv-head" title={say(C.compare, lang)} />
          {toHead.changes.length === 0 ? <p>{say(C.none, lang)}</p>
            : <ul>{toHead.changes.map((c) => <li key={c.path}>
              {plain(c, lang)}</li>)}</ul>}
        </Card>
      )}
      <Card as="section" labelledBy="cv-rb" informational>
        <SectionHeader level={2} id="cv-rb" title={say(C.rollback, lang)} />
        <p>{rb === null ? say(C.rbNow, lang) : rb.ok ? say(C.rbOk, lang,
          { n: one.number }) : say(C.rbNo, lang,
          { why: rb.problems.join(" ") })}</p>
      </Card>
      <Card as="section" labelledBy="cv-how" informational>
        <SectionHeader level={2} id="cv-how" title={say(C.explain, lang)} />
        <p>{say(C.explainBody, lang)}</p>
      </Card>
      <p><a className={`${b.btn} ${b.secondary} ${s.tap}`}
        href={base()}>{say(C.back, lang)}</a></p>
    </div>
  );
}
