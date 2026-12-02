import { Outside } from "../shell/Outside";
import { RowChevron, RowLink } from "../ui/RowLink";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { Empty, PageHead } from "../ui/templates";
import { maySuggest } from "./access";
import { groupWord, reviewHref, use360 } from "./store";
import { requestsFor, subjectOf } from "./view";
import { useW } from "./words";
import s from "./review360.module.css";

/**
 * `#/review360/requests`: the feedback others have asked of me. Every
 * person answers requests, so an employee or a manager with none sees
 * the standard empty state: what the page is for, and the next step
 * (suggest my raters) when I am a subject in an open cycle. The IT
 * manager and a read-only seat get none of it (access.ts), so they are
 * refused the page as Give refuses them.
 */
export function Requests() {
  const { w, f } = useW();
  const { cycles, viewer, name } = use360();
  if (viewer.role === "it" || viewer.readOnly) return <Outside />;
  const rows = requestsFor(cycles, viewer.me);
  const own = cycles.find((c) => c.state === "open" &&
    subjectOf(cycles, c.id, viewer.me) !== undefined &&
    maySuggest(viewer, viewer.me));
  return (
    <section className={s.page} aria-labelledby="r3q-h">
      <PageHead id="r3q-h" title={w.navRequests} lede={w.reqLede} />
      <Card container pad="none">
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
      </Card>
      {rows.length === 0 && (
        <>
          <Empty compact title={w.reqNone} why={w.reqWhy}
            action={own === undefined ? undefined : (
              <a className={`${b.btn} ${b.secondary}`}
                href={reviewHref("subject", own.id, viewer.me)}>
                {w.reqSuggest}</a>)} />
          <p className={s.muted}>{w.reqHow}</p>
        </>
      )}
    </section>
  );
}
