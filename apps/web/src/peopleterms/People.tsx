import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { RowLink } from "../ui/RowLink";
import { Avatar, Card, StatusChip } from "../ui/kit";
import { Empty } from "../ui/templates";
import { activeIds } from "./access";
import {
  assignmentOn,
  baseTerms,
  categoriesOf,
  openChange,
  termsOn,
} from "./model";
import { Page } from "./Shell";
import { useW } from "./strings";
import s from "./pterms.module.css";

/** `#/pterms/people`: everyone with the terms in force, the category
 * (contingent staff are marked) and any change waiting. */
export function PeopleList() {
  const { lang, w } = useW();
  const { data, state } = useDemo();
  const [find, setFind] = useState("");
  const [cat, setCat] = useState("");
  const today = data.people.asOf;
  const cats = categoriesOf(state.ptCategories);
  const rows = activeIds(data).flatMap((id) => {
    const p = data.people.person(id);
    if (p === null) return [];
    const a = assignmentOn(state.ptAssign, id, today);
    const c = cats.find((x) => x.id === a?.categoryId) ?? null;
    if (find.trim() !== "" && !p.name[lang].toLowerCase()
      .includes(find.trim().toLowerCase())) return [];
    if (cat !== "" && c?.id !== cat) return [];
    return [{ p, c, t: termsOn(baseTerms(p), state.ptChanges, id, today)
      .terms, open: openChange(state.ptChanges, id) !== null }];
  });
  return (
    <Page id="pp-h" title={w("peopleTitle")} lede={w("peopleLede")} links>
      <div className={s.filters}>
        <div className={s.field}>
          <label className={s.label} htmlFor="pt-find">{w("search")}</label>
          <input id="pt-find" className={s.input} value={find}
            onChange={(e) => setFind(e.target.value)} />
        </div>
        <div className={s.field}>
          <label className={s.label} htmlFor="pt-cat">{w("filterCat")}
          </label>
          <select id="pt-cat" className={s.input} value={cat}
            onChange={(e) => setCat(e.target.value)}>
            <option value="">{w("allCats")}</option>
            {cats.map((c) => <option key={c.id} value={c.id}>
              {c[lang]}</option>)}
          </select>
        </div>
      </div>
      {rows.length === 0 ? <Empty compact title={w("noRows")} /> : (
        <Card container pad="none">
          <ul className={s.list} data-testid="pt-people">
            {rows.map((r) => (
              <li key={r.p.id} data-testid={`pt-row-${r.p.id}`}>
                <RowLink className={s.item}
                  href={hrefOf("pterms", "person", r.p.id)}>
                  <Avatar id={r.p.id} name={r.p.name[lang]} size={32} />
                  <span className={s.text}>
                    <strong>{r.p.name[lang]}</strong>
                    <span className={s.lineEnd}>{r.c === null
                      ? w("noCat") : r.c[lang]}</span>
                  </span>
                  {r.c?.contingent === true && (
                    <StatusChip tone="neutral" quiet>
                      {w("contingent")}</StatusChip>)}
                  <span className={s.lineEnd}>{[r.t.probationEndDate === null
                    ? w("noProb") : w("probUntil", { date: formatDate(
                      r.t.probationEndDate, lang) }),
                  w("hoursDay", { n: r.t.normalHoursPerDay }),
                  w(r.t.shiftWorker ? "shift" : "notShift")].join(" · ")}
                  </span>
                  {r.open && <StatusChip tone="attention">{w("waiting")}
                  </StatusChip>}
                </RowLink>
              </li>))}
          </ul>
        </Card>)}
    </Page>
  );
}
