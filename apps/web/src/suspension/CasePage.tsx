import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { PageFoot, PageHead, StatusPill } from "../ui/templates";
import { CaseActions } from "./Actions";
import { TONE } from "./List";
import { isOwn, shownOn, visibleCases } from "./model";
import { PayEffect } from "./PayEffect";
import { useS } from "./text";
import { CAT_KEY, EVENT_KEY, STATUS_KEY } from "./words";
import s from "./suspension.module.css";

/** `#/suspension/<id>`: one suspension. HR and the General manager read
 * it all; a person reads their own status, dates and outcome only. */
export function SuspensionCase(p: { id: string }) {
  const x = useS();
  const { lang } = useLocale();
  const { data, state } = useDemo();
  const k = visibleCases(data, state).find((c) => c.id === p.id);
  if (k === undefined) {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <PageHead title={x("caseTitle")} />
        <p className={s.note} role="status">{x("notFound")}</p>
        <PageFoot />
      </section>
    );
  }
  const staff = state.role === "hr" || state.role === "gm";
  const own = isOwn(data, state, k.employeeId);
  const name = data.people.person(k.employeeId)?.name[lang] ?? k.employeeId;
  const day = (iso: string): string => formatDate(iso, lang);
  const shown = shownOn(k, data.people.asOf);
  const money = staff && k.signedOn !== null;
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="sc-h">
      <PageHead id="sc-h" title={x("caseHead", { name, ref: k.reference })}
        back={{ label: x("back"), href: staff ? hrefOf("suspension")
          : hrefOf("suspension", "person", k.employeeId) }}
        badge={<StatusPill tone={TONE[shown]}>
          {x(STATUS_KEY[shown])}</StatusPill>} />
      <div className={s.split}>
        <div className={s.page}>
          <dl className={s.facts}>
            <dt>{x("rPerson")}</dt><dd>{name}</dd>
            <dt>{x("rCategory")}</dt><dd>{x(CAT_KEY[k.category])}</dd>
            <dt>{x("rStart")}</dt><dd>{day(k.start)}</dd>
            <dt>{x("rReview")}</dt><dd>{day(k.review)}</dd>
            <dt>{x("rOpened")}</dt><dd>{day(k.openedOn)}</dd>
            {k.endedOn !== null && (
              <><dt>{x("rEnded")}</dt><dd>{day(k.endedOn)}</dd></>)}
          </dl>
          {staff && k.note !== "" && (
            <div className={s.block}>
              <h2 className={s.h2}>{x("rNote")}</h2>
              <p data-testid="susp-note">{k.note}</p>
            </div>)}
          {staff && k.status === "declined" && (
            <div className={s.block}>
              <h2 className={s.h2}>{x("rDeclined")}</h2><p>{k.reason}</p>
            </div>)}
          {staff && k.status === "taken-back" && (
            <div className={s.block}>
              <h2 className={s.h2}>{x("rTaken")}</h2><p>{k.reason}</p>
            </div>)}
          {k.status === "lifted" && (
            <div className={s.block}>
              <h2 className={s.h2}>{x("rOutcome")}</h2>
              <p data-testid="susp-outcome">{k.outcome}</p>
            </div>)}
          {money && <PayEffect employeeId={k.employeeId} start={k.start} />}
          <div className={s.block}>
            <h2 className={s.h2}>{x("historyTitle")}</h2>
            <ol className={s.history}>
              {k.events.map((e, i) => (
                <li key={`${e.kind}${i}`}>{x("evLine", { day: day(e.on),
                  event: x(EVENT_KEY[e.kind]) })}</li>))}
            </ol>
          </div>
        </div>
        <aside className={s.block} aria-label={x("actionsTitle")}>
          <h2 className={s.h2}>{x("actionsTitle")}</h2>
          {own && !staff ? <p className={s.muted}>{x("ownNote")}</p>
            : <CaseActions k={k} />}
        </aside>
      </div>
      <PageFoot />
    </section>
  );
}
