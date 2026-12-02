import { useMemo, useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { Unavailable } from "./Unavailable";
import b from "../ui/button.module.css";
import { Avatar, Card, StatusChip } from "../ui/kit";
import { PageFoot, PageHead } from "../ui/templates";
import t0 from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { planBatch } from "./bulk";
import { matches } from "./model";
import { reasonText } from "./ReasonText";
import { runBatch } from "./run";
import { batchId } from "./state";
import s from "../asks/asks.module.css";
import m from "./mailmerge.module.css";

/**
 * `#/mailmerge/bulk/<template>`: choose people, see for each whether
 * the letter can be made (and why not), then make them all. Each
 * letter is its own request on the signing chain; the batch page lists
 * the result, a reason for every person who lacks a required field.
 */
export function Bulk(p: { id: string }) {
  const { data, state, dispatch } = useDemo();
  const { t, lang } = useLocale();
  const toast = useToast();
  const tpl = state.mmTemplates.find((x) => x.id === p.id) ?? null;
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [picked, setPicked] = useState<readonly string[]>([]);
  const people = data.people.people().filter((x) => x.status !== "left");
  const shown = people.filter((x) => (dept === "" ||
    x.departmentId === dept) && matches(`${x.name[lang]} ${x.number}`, q));
  const depts = useMemo(() => [...new Map(people.map((x) =>
    [x.departmentId, x.department[lang]])).entries()], [people, lang]);
  const plan = useMemo(() => tpl === null ? [] : planBatch(data, state, tpl,
    picked), [data, state, tpl, picked]);
  if (tpl === null) {
    return <Unavailable back={{ label: t("mailmerge.back"),
      href: hrefOf("mailmerge") }} />;
  }
  const toggle = (id: string): void => setPicked((x) => x.includes(id)
    ? x.filter((y) => y !== id) : [...x, id]);
  const make = (): void => {
    const r = runBatch(dispatch, plan, state.nextAsk, tpl,
      personFor(data, state.role), data.signing.asOf);
    toast.show(t("mailmerge.done", { made: r.made, failed: r.failed }));
    navigate("mailmerge", "batch", batchId(state.mmSeq));
  };
  const by = new Map(plan.map((r) => [r.employeeId, r]));
  return (
    <div className={t0.page}>
      <PageHead title={t("mailmerge.bulkTitle", { name: tpl.name })}
        lede={t("mailmerge.bulkLede")}
        back={{ label: t("mailmerge.back"), href: hrefOf("mailmerge") }} />
      <div className={m.row}>
        <input type="search" className={s.search} value={q}
          aria-label={t("mailmerge.pickSearch")}
          placeholder={t("mailmerge.pickSearch")}
          onChange={(e) => setQ(e.target.value)} />
        <select aria-label={t("mailmerge.pickDept")} value={dept}
          onChange={(e) => setDept(e.target.value)}>
          <option value="">{t("mailmerge.allDepts")}</option>
          {depts.map(([id, name]) => (
            <option key={id} value={id}>{name}</option>))}
        </select>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setPicked([...new Set([...picked,
            ...shown.map((x) => x.id)])])}>
          {t("mailmerge.selectShown")}</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => setPicked([])}>{t("mailmerge.clear")}</button>
      </div>
      <p className={s.muted} role="status" data-count="selected">
        {t("mailmerge.selected", { n: picked.length })}</p>
      <Card container pad="none">
        <ul className={m.people} aria-label={t("mailmerge.check")}>
          {shown.map((x) => {
            const r = by.get(x.id);
            const stop = r !== undefined && r.reason !== null;
            return (
              <li key={x.id} className={m.person} data-person={x.id}>
                <input type="checkbox" checked={picked.includes(x.id)}
                  aria-label={x.name[lang]} onChange={() => toggle(x.id)} />
                <Avatar id={x.id} name={x.name[lang]} size={32} />
                <span>{x.name[lang]}<span className={m.tag}>
                  {" "}{x.role[lang]}</span></span>
                <span data-ready={r !== undefined && !stop}>
                  {r === undefined ? null : (
                    <StatusChip quiet tone={stop ? "attention" : "positive"}>
                      {stop ? reasonText(r.reason!, t, lang)
                        : t("mailmerge.ready")}
                    </StatusChip>)}
                </span>
              </li>);
          })}
        </ul>
      </Card>
      {picked.length === 0 && <p className={s.muted}>
        {t("mailmerge.chooseSome")}</p>}
      <div className={m.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={picked.length === 0} onClick={make}>
          {t("mailmerge.makeN", { n: picked.length })}</button>
      </div>
      <details>
        <summary>{t("mailmerge.counts")}</summary>
        <p className={s.muted}>{t("mailmerge.countsText")}</p>
      </details>
      <PageFoot />
    </div>
  );
}
