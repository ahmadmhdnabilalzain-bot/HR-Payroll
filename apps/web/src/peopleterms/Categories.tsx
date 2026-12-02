import { useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { mayEdit } from "./access";
import {
  type Category,
  categoriesOf,
  MAX_CATEGORIES,
  nextCategoryId,
  validCategoryList,
} from "./model";
import { Page } from "./Shell";
import { useW, WORDS, type WordKey } from "./strings";
import s from "./pterms.module.css";

type Flag = "countsInHeadcount" | "receivesLeave" | "receivesGratuity" |
  "paidThroughPayroll" | "contingent";
const FLAGS: [Flag, WordKey][] = [["countsInHeadcount", "fHead"],
  ["receivesLeave", "fLeave"], ["receivesGratuity", "fGrat"],
  ["paidThroughPayroll", "fPaid"], ["contingent", "fContingent"]];

/** `#/pterms/categories`: the company's list with its flags. HR saves a
 * new version; nothing is removed (people may be placed in a category). */
export function CategoriesPage() {
  const { lang, w } = useW();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const saved = categoriesOf(state.ptCategories);
  const [list, setList] = useState<Category[]>(() => [...saved]);
  const [bad, setBad] = useState(false);
  const may = mayEdit(state);
  const put = (i: number, c: Category): void =>
    setList(list.map((x, j) => j === i ? c : x));
  const last = state.ptCategories.at(-1);
  return (
    <Page id="pc-h" title={w("catsTitle")} lede={w("catsLede")} links>
      <form className={s.catForm} aria-label={w("catsTitle")}
        onSubmit={(e) => {
          e.preventDefault();
          if (!may) return;
          const ok = validCategoryList(list, saved);
          setBad(!ok);
          if (!ok) return;
          dispatch({ type: "pt-cat-save", list,
            by: personFor(data, state.role), on: data.people.asOf });
          toast.show(w("catsSaved"));
        }}>
        {list.map((c, i) => (
          <div key={c.id} data-testid={`pt-cat-${c.id}`}>
            <Card container pad="md">
              <div className={s.catRow}>
                <div className={s.field}>
                  <label className={s.label} htmlFor={`pt-en-${c.id}`}>
                    {w("nameEn")}</label>
                  <input id={`pt-en-${c.id}`} className={s.input}
                    value={c.en} disabled={!may}
                    onChange={(e) => put(i, { ...c, en: e.target.value })} />
                </div>
                <div className={s.field}>
                  <label className={s.label} htmlFor={`pt-ar-${c.id}`}>
                    {w("nameAr")}</label>
                  <input id={`pt-ar-${c.id}`} className={s.input} dir="rtl"
                    value={c.ar} disabled={!may}
                    onChange={(e) => put(i, { ...c, ar: e.target.value })} />
                </div>
                <div className={s.flags}>
                  {FLAGS.map(([f, k]) => (
                    <label key={f} className={s.check}>
                      <input type="checkbox" checked={c[f]} disabled={!may}
                        aria-label={`${c[lang]}: ${w(k)}`}
                        onChange={(e) => put(i, { ...c,
                          [f]: e.target.checked })} />
                      {w(k)}</label>))}
                </div>
              </div>
            </Card>
          </div>))}
        <p className={s.muted}>{w("catsKeep")}</p>
        {bad && <p className={`${s.note} ${s.alert}`} role="alert">
          {w("errCats")}</p>}
        {may && (
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={list.length >= MAX_CATEGORIES}
              onClick={() => setList([...list, { id: nextCategoryId(list),
                en: WORDS.newCat.en, ar: WORDS.newCat.ar,
                countsInHeadcount: true, receivesLeave: true,
                receivesGratuity: false, paidThroughPayroll: true,
                contingent: false }])}>{w("addCat")}</button>
            <button type="submit" className={`${b.btn} ${b.primary}`}>
              {w("saveCats")}</button>
          </div>)}
      </form>
      {last !== undefined && (
        <p className={s.muted}>{w("catsVersion", { n: last.version,
          date: formatDate(last.on, lang),
          name: data.people.person(last.by)?.name[lang] ?? last.by })}</p>)}
    </Page>
  );
}
