import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { useReportsSource } from "../reports/load";
import { Card, SectionHeader } from "../ui/kit";
import { Money } from "../ui/Money";
import { Empty } from "../ui/templates";
import { diffsFor, mayReadDiffs, type Side } from "./model";
import s from "./auditdiff.module.css";

const View = (p: { v: Side }) => "fils" in p.v
  ? <Money value={p.v.fils} size="sm" />
  : <span className={s.mono}>{p.v.text}</span>;

/**
 * "What changed": the old and the new value of a bank account or a
 * salary beside who did it and when, from the same trail. Bank
 * accounts are masked to the last four characters; salaries mask with
 * Hide amounts. Not shown to IT, who see no pay, or to the read-only
 * board. Entries made before this session have no old value on file,
 * so they are not listed.
 */
export function AuditChanges() {
  const { data, state, source } = useDemo();
  const { lang, t } = useLocale();
  const src = useReportsSource();
  const allowed = mayReadDiffs(state.role, state.readOnly,
    state.supportId);
  const rows = useMemo(() => {
    if (!allowed) return [];
    const trail = src.auditWith(state.auditAdded).rows;
    const base = source.at({});
    const n = state.auditAdded.length;
    return diffsFor({ data, state,
      baseMasked: (id) => base.people.person(id)?.ibanMasked ?? null,
      whenAdded: (i) => trail[trail.length - n + i]?.when ?? null });
  }, [allowed, src, state, data, source]);
  if (!allowed) return null;
  const name = (id: string | null): string => id === null ?
    t("swMisc.auditNotRecorded")
    : data.people.person(id)?.name[lang] ?? id;
  return (
    <div className={s.wrap}>
      <Card as="section" labelledBy="diff-title" pad="md">
        <SectionHeader level={2} id="diff-title"
          title={t("swMisc.auditTitle")} />
        <p className={s.lede}>{t("swMisc.auditLede")}</p>
        {rows.length === 0 ? (
          <Empty compact title={t("swW2F.auditEmptyTitle")}
            why={t("swW2F.auditEmptyWhy")} />
        ) : (
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">{t("swMisc.auditColPerson")}</th>
                <th scope="col">{t("swMisc.auditColField")}</th>
                <th scope="col">{t("swMisc.auditColOld")}</th>
                <th scope="col">{t("swMisc.auditColNew")}</th>
                <th scope="col">{t("swMisc.auditColWho")}</th>
                <th scope="col">{t("swMisc.auditColWhen")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <th scope="row">{name(r.personId)}</th>
                  <td>{r.field}</td>
                  <td><View v={r.old} /></td>
                  <td><View v={r.now} /></td>
                  <td>{r.byWord} {name(r.by)}</td>
                  <td>{r.at ?? r.on}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
