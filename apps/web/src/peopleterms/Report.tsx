import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { Drawer, useDrawerParam } from "../ui/Drawer";
import { RowLink } from "../ui/RowLink";
import { Avatar, Card, StatTile, StatusChip } from "../ui/kit";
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
      <ul className={s.tiles} data-testid="pt-report">
        {r.rows.map((x) => (
          <li key={x.category.id} data-testid={`pt-report-${x.category.id}`}>
            <StatTile href={hrefOf("pterms", "category", x.category.id)}
              label={<>{x.category[lang]}{x.category.contingent && <>
                {" "}<StatusChip tone="neutral" quiet>
                {w("contingent")}</StatusChip></>}</>}
              value={w("rCount", { n: x.ids.length })} />
          </li>))}
        <li data-testid="pt-report-none">
          <StatTile href={hrefOf("pterms", "category", "none")}
            label={w("rUnassigned")}
            value={w("rCount", { n: r.unassigned.length })} />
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
        <Card container pad="none">
          <ul className={s.list} data-testid="pt-drill">
            {ids.map((id) => {
              const who = data.people.person(id);
              const shown = who?.name[lang] ?? id;
              return (
                <li key={id}>
                  <RowLink className={s.item}
                    href={hrefOf("pterms", "person", id)}>
                    <Avatar id={id} name={shown} size={32} />
                    <span className={s.text}>
                      <strong>{shown}</strong>
                      <span className={s.lineEnd}>{who?.role[lang]}</span>
                    </span>
                  </RowLink>
                </li>);
            })}
          </ul>
        </Card>)}
    </Page>
  );
}
