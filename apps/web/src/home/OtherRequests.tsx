import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { myRequestItems } from "../me/requests-model";
import { personFor } from "../demo/time-off";
import { Empty } from "../ui/templates";
import { LinkItem } from "../ui/RowLink";
import s from "./Self.module.css";

/**
 * What the viewer asked for besides leave: letters, questions to HR,
 * air tickets, changes of details, expense claims. One list with the
 * count of what still waits, from the same function as "My requests
 * and letters" (me/requests-model.ts).
 */
export function OtherRequests() {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const rows = myRequestItems(data, state, personFor(data, state.role), t);
  const open = rows.filter((r) => r.open).length;
  return (
    <section className={s.list} aria-label={t("home.otherRequests")}>
      <h2 className={s.listTitle}>
        {t("home.otherRequests")}
        {open > 0 && <span className={s.meta} data-count={open}>
          {" · "}{t("home.otherRequestsOpen", { count: open })}</span>}
      </h2>
      {rows.length === 0 ? <Empty compact
        title={t("home.otherRequestsEmpty")} /> : (
        <ul className={s.rows}>
          {rows.map((r) => <Row key={r.id} href={r.href}
            title={r.title} kind={r.kind} word={r.word} />)}
        </ul>
      )}
    </section>
  );
}

function Row(p: { href: string | undefined; title: string; kind: string;
  word: string }) {
  return (
    <LinkItem href={p.href} className={s.row}>
      <div className={s.rowMain}>
        <span className={s.rowTitle}>{p.title}</span>
        <span className={s.meta}>{p.kind}</span>
      </div>
      <div className={s.rowActions}><span className={s.state}>{p.word}
      </span></div>
    </LinkItem>
  );
}
