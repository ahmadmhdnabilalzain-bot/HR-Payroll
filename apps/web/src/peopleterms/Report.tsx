import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { Drawer, useDrawerParam } from "../ui/Drawer";
import { RowLink } from "../ui/RowLink";
import { Empty } from "../ui/templates";
import { activeIds } from "./access";
import { categoriesOf, reportOf } from "./model";
import { Page } from "./Shell";
import { useW } from "./strings";
import s from "./pterms.module.css";

/** `#/pterms/report`: counts per category, each drilling to its people.
 * The figures belong to these pages only. */
export function ReportPage() {
  const { lang, w } = useW();
  const { data, state } = useDemo();
  const [open, setOpen] = useDrawerParam("pt-report");
  const r = reportOf(categoriesOf(state.ptCategories), state.ptAssign,
    activeIds(data), data.people.asOf);
  return (
    <Page id="pr-h" title={w("reportTitle")} lede={w("reportLede")} links>
      <ul className={s.list} data-testid="pt-report">
        {r.rows.map((x) => (
          <li key={x.category.id} data-testid={`pt-report-${x.category.id}`}>
            <RowLink className={s.line}
              href={hrefOf("pterms", "category", x.category.id)}>
              <strong>{x.category[lang]}</strong>
              {x.category.contingent && (
                <span className={s.mark}>{w("contingent")}</span>)}
              <span className={s.lineEnd}>{w("rCount", { n: x.ids.length })}
              </span>
            </RowLink>
          </li>))}
        <li data-testid="pt-report-none">
          <RowLink className={s.line}
            href={hrefOf("pterms", "category", "none")}>
            <strong>{w("rUnassigned")}</strong>
            <span className={s.lineEnd}>{w("rCount", {
              n: r.unassigned.length })}</span>
          </RowLink>
        </li>
      </ul>
      <p className={s.muted} data-testid="pt-counted">
        {w("rCounted", { n: r.counted, total: r.total })}</p>
      <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => setOpen(true)}>{w("explain")}</button></div>
      <Drawer open={open} onClose={() => setOpen(false)}
        title={w("rExplainTitle")}>
        <p>{w("rExplain")}</p>
      </Drawer>
    </Page>
  );
}

/** `#/pterms/category/<id>`: the people in one category (`none`: those
 * with no category yet). */
export function CategoryPeople(p: { id: string }) {
  const { lang, w } = useW();
  const { data, state } = useDemo();
  const cats = categoriesOf(state.ptCategories);
  const r = reportOf(cats, state.ptAssign, activeIds(data),
    data.people.asOf);
  const row = r.rows.find((x) => x.category.id === p.id);
  const ids = p.id === "none" ? r.unassigned : row?.ids ?? [];
  const name = p.id === "none" ? w("rUnassigned")
    : row?.category[lang] ?? p.id;
  return (
    <Page id="pk-h" title={w("drillTitle", { cat: name })}
      back={{ label: w("navReport"), href: hrefOf("pterms", "report") }}>
      {ids.length === 0 ? <Empty compact title={w("noRows")} /> : (
        <ul className={s.list} data-testid="pt-drill">
          {ids.map((id) => (
            <li key={id}>
              <RowLink className={s.line}
                href={hrefOf("pterms", "person", id)}>
                <strong>{data.people.person(id)?.name[lang] ?? id}</strong>
                <span className={s.lineEnd}>
                  {data.people.person(id)?.role[lang]}</span>
              </RowLink>
            </li>))}
        </ul>)}
    </Page>
  );
}
