import { RowChevron, RowLink } from "../ui/RowLink";
import { Empty, PageHead } from "../ui/templates";
import { groupWord, reviewHref, use360 } from "./store";
import { requestsFor } from "./view";
import { useW } from "./words";
import s from "./review360.module.css";

/** `#/review360/requests`: the feedback others have asked of me. */
export function Requests() {
  const { w, f } = useW();
  const { cycles, viewer, name } = use360();
  const rows = viewer.role === "it" ? []
    : requestsFor(cycles, viewer.me);
  return (
    <section className={s.page} aria-labelledby="r3q-h">
      <PageHead id="r3q-h" title={w.navRequests} lede={w.reqLede} />
      <ul className={s.rows} aria-label={w.navRequests}>
        {rows.map((r) => (
          <li key={`${r.cycleId}${r.subjectId}`}>
            <RowLink className={s.row}
              href={reviewHref("give", r.cycleId, r.subjectId)}>
              <span className={s.rowMain}>
                {f("reqAbout", { name: name(r.subjectId) })}
                <small>{f("reqAs", { group: groupWord(w, r.group, true),
                  cycle: r.cycleName })}</small></span>
              <span className={s.actions}>
                <span>{r.done ? w.reqDone : w.reqTodo}</span>
                <RowChevron />
              </span>
            </RowLink>
          </li>))}
      </ul>
      {rows.length === 0 && <Empty compact title={w.reqNone} />}
    </section>
  );
}
