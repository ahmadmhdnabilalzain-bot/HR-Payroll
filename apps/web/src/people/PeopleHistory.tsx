import { useMemo } from "react";
import { diffsFor, mayReadDiffs, type Side } from "../auditdiff/model";
import { useDemo } from "../demo/state";
import { formatDayMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { useReportsSource } from "../reports/load";
import { Money } from "../ui/Money";
import { Guide } from "../ui/templates";
import s from "./PeopleWorkspace.module.css";

const View = (p: { v: Side }) => "fils" in p.v
  ? <Money value={p.v.fils} size="sm" /> : <span>{p.v.text}</span>;

/**
 * What changed on one person's record: the old value, the new value,
 * who signed it off (or saved it) and when. From the same trail as
 * the audit view; nothing here is typed. Not for IT or the read-only
 * board (no pay for them).
 */
export function HistoryList(p: { personId: string }) {
  const { lang, t } = useLocale();
  const { data, state, source } = useDemo();
  const src = useReportsSource();
  const allowed = mayReadDiffs(state.role, state.readOnly);
  const rows = useMemo(() => {
    if (!allowed) return [];
    const trail = src.auditWith(state.auditAdded).rows;
    const base = source.at({});
    const n = state.auditAdded.length;
    return diffsFor({ data, state,
      baseMasked: (id) => base.people.person(id)?.ibanMasked ?? null,
      whenAdded: (i) => trail[trail.length - n + i]?.when ?? null })
      .filter((r) => r.personId === p.personId);
  }, [allowed, src, state, data, source, p.personId]);
  if (!allowed) {
    return <Guide title={t("people.wsHideT")} why={t("people.wsHideW")} />;
  }
  if (rows.length === 0) {
    return (
      <Guide title={t("people.wsGt")} why={t("people.wsGw")}
        steps={[t("people.wsS1"), t("people.wsS2"), t("people.wsS3")]} />);
  }
  return (
    <ol className={s.history}>
      {rows.map((r) => (
        <li key={r.id}>
          <p className={s.name}>{r.field}</p>
          <p className={s.change}>
            <View v={r.old} /> <span aria-hidden="true">{"→"}</span>{" "}
            <View v={r.now} />
          </p>
          <p className={s.muted}>
            {r.byWord}{" "}
            {r.by === null ? t("people.wsNotRecorded")
              : data.people.person(r.by)?.name[lang] ?? r.by}
            {", "}{formatDayMonth(r.on, lang)}
          </p>
        </li>
      ))}
    </ol>
  );
}
