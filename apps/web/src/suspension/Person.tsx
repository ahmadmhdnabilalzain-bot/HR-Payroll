import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Guide, PageFoot, PageHead, StatusPill } from "../ui/templates";
import { Outside } from "../shell/Outside";
import { Card } from "../ui/kit";
import { TONE } from "./List";
import { isOwn, shownOn, visibleCases } from "./model";
import { useS } from "./text";
import { CAT_KEY, STATUS_KEY } from "./words";
import s from "./suspension.module.css";

/** `#/suspension/person/<id>`: the history on a person's file. HR and
 * the General manager read anyone's; a person reads their own,
 * read only (status and dates, never the note or pay). */
export function PersonSuspension(p: { employeeId: string }) {
  const x = useS();
  const { lang } = useLocale();
  const { data, state } = useDemo();
  const person = data.people.person(p.employeeId);
  const staff = state.role === "hr" || state.role === "gm";
  const may = person !== null && state.role !== "it" &&
    (staff || isOwn(data, state, p.employeeId));
  if (!may) {
    return <Outside />;
  }
  const today = data.people.asOf;
  const rows = visibleCases(data, state).filter((k) =>
    k.employeeId === p.employeeId);
  const live = rows.find((k) => k.status === "signed" ||
    k.status === "open");
  const now = live === undefined ? x("stNone")
    : x(STATUS_KEY[shownOn(live, today)]);
  const title = isOwn(data, state, p.employeeId) ? x("myTitle")
    : x("personTitle", { name: person.name[lang] });
  const day = (iso: string): string => formatDate(iso, lang);
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="sp-h">
      <PageHead id="sp-h" title={title} lede={x("personLede")}
        {...(staff ? { back: { label: x("back"),
          href: hrefOf("suspension") } } : {})} />
      <Card informational className={s.block}>
        <dl className={s.facts}>
          <dt>{x("statusNow")}</dt>
          <dd data-testid="susp-now">{now}</dd>
          {live !== undefined && (
            <>
              <dt>{x("rStart")}</dt><dd>{day(live.start)}</dd>
              <dt>{x("rReview")}</dt><dd>{day(live.review)}</dd>
            </>)}
        </dl>
      </Card>
      {rows.length === 0 ? (
        <div data-testid="susp-person-none">
          <Guide title={x("gPersT")} why={x("gPersW")}
            steps={[x("gS1"), x("gS2"), x("gS3")]} /></div>
      ) : (
        <Card container pad="md">
          <ul className={s.list} data-testid="susp-person-list">
            {rows.map((k) => (
              <li key={k.id} className={s.line}>
                <a href={hrefOf("suspension", k.id)}>{k.reference}</a>
                <span className={s.lineEnd}>
                  {`${x(CAT_KEY[k.category])} · ${day(k.start)}`}</span>
                <StatusPill tone={TONE[shownOn(k, today)]}>
                  {x(STATUS_KEY[shownOn(k, today)])}</StatusPill>
              </li>))}
          </ul>
        </Card>)}
      <PageFoot />
    </section>
  );
}
