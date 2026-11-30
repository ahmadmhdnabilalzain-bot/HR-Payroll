import { mayDecide } from "../demo/approvals";
import { isBlocking, openIssues } from "../demo/derive";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDayMonth, formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { gmBoard, hrBoard } from "./board/tiles";
import { titleIn } from "./inbox/lang";
import { waitingRows } from "./waiting";
import { areaHref } from "./inbox/model";
import s from "./Columns.module.css";

/** Rows each list shows before "All priorities". */
const TOP = 6;

/**
 * "Waiting for a decision": the top four, each a whole-row link with
 * its action word at the end (Decide when the viewer is the checker,
 * Open otherwise). "All N priorities" opens the rest of Home.
 */
export function Decisions(p: { onAll(): void }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const rows = waitingRows(data, state);
  const all = rows.approvals;
  const total = rows.total;
  const tiles = state.role === "gm" ? gmBoard(data, state)
    : hrBoard(data, state);
  return (
    <section className={s.col} aria-labelledby="dec-title">
      <header className={s.head}>
        <h2 id="dec-title" className={s.title}>
          {t("home.decTitle")}
          <span className={s.count}>{formatNumber(total, lang)}</span>
        </h2>
        <a className={s.all} href="#all-priorities" onClick={(e) => {
          e.preventDefault();
          p.onAll();
        }}>{t("home.decAll", { count: tiles.length })}</a>
      </header>
      {total === 0 ? <p className={s.empty}>{t("home.decNone")}</p> : (
        <ul className={s.rows}>
          {all.slice(0, TOP).map((a) => {
            const who = a.employeeId ?? a.makerId;
            const mine = mayDecide(data, state.role, a);
            return (
              <li key={a.id} className={s.row}>
                <a className={s.rowLink} href={itemHref("decision", a.id)}>
                  <span className={s.main}>
                    <span className={s.what}>{a.title[lang]}</span>
                    <span className={s.who}>
                      {data.employee(who).name[lang]}
                      {", "}{formatDayMonth(a.requestedOn, lang)}
                    </span>
                  </span>
                  <span className={s.act}>
                    {mine ? t("home.decDecide") : t("home.decOpen")}
                  </span>
                </a>
              </li>
            );
          })}
          {rows.tasks.slice(0, Math.max(0, TOP - all.length)).map((x) => (
            <li key={x.id} className={s.row}>
              <a className={s.rowLink} href={x.href}>
                <span className={s.main}>
                  <span className={s.what}>{titleIn(x, lang)}</span>
                  <span className={s.who}>{x.detail}</span>
                </span>
                <span className={s.act}>{t("home.decDecide")}</span>
              </a>
            </li>
          ))}
          {total > TOP && (
            <li className={s.row}>
              <a className={s.all} href={hrefOf("home", "decisions")}>
                {t("home.decMore", { count: total - TOP })}</a>
            </li>
          )}
        </ul>
      )}
    </section>
  );
}

/** "Fix": what stops or spoils the run, the stopping ones first. */
export function Fixes() {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const list = openIssues(data, state)
    .sort((a, b) => Number(isBlocking(b)) - Number(isBlocking(a)));
  const held = list.filter(isBlocking).length;
  return (
    <section className={s.col} aria-labelledby="fix-title">
      <header className={s.head}>
        <h2 id="fix-title" className={s.title}>
          {t("home.fixTitle")}
          <span className={s.count}>{formatNumber(list.length, lang)}</span>
        </h2>
      </header>
      {list.length === 0 ? <p className={s.empty}>{t("home.fixNone")}</p> : (
        <ul className={s.rows}>
          {list.slice(0, TOP).map((i) => (
            <li key={i.id} className={s.row}>
              <a className={s.rowLink} href={itemHref("pay-issue", i.id)}>
                <span className={s.main}>
                  <span className={s.what}>
                    {i.employeeId === null ? i.title[lang]
                      : data.employee(i.employeeId).name[lang]}
                  </span>
                  <span className={s.who}>{i.title[lang]}</span>
                </span>
                <span className={s.act}>
                  {state.role === "hr" ? t("home.fixAct")
                    : t("home.decOpen")}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {held > 0 && (
        <p className={s.note}>{t("home.fixNote", { count: held })}</p>
      )}
    </section>
  );
}

/**
 * "Coming up": a short text timeline with rules, not cards. Each line
 * has a date and a sentence, from the same sources as the cards
 * below: who is out today, the sign-off and pay days, the nearest
 * paper that ends.
 */
export function ComingUp() {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const cal = data.payCalendar();
  const day = data.board.today();
  const away = day.absent + day.noRecord;
  const doc = [...data.documents()].sort((a, b) => a.daysLeft - b.daysLeft)
    .find((d) => d.daysLeft >= 0);
  type Row = { key: string; on: string; when: string; sub: string;
    text: string; href: string };
  const later: Row[] = [
    { key: "sign", on: cal.approveBy,
      when: formatDayMonth(cal.approveBy, lang), sub: "",
      text: t("home.comingSign"), href: hrefOf("pay-run", "approve") },
    ...(doc === undefined ? [] : [{ key: "doc", on: doc.expiresOn,
      when: formatDayMonth(doc.expiresOn, lang), sub: "",
      text: t("home.comingDoc", { name: data.employee(doc.employeeId)
        .name[lang], kind: doc.kind[lang] }),
      href: hrefOf("people", doc.employeeId) }]),
    { key: "pay", on: cal.payday,
      when: formatDayMonth(cal.payday, lang), sub: "",
      text: t("home.comingPay"), href: hrefOf("pay-run", "pay") },
  ].sort((a, b) => a.on.localeCompare(b.on));
  const rows: Row[] = [{ key: "out", on: cal.asOf,
    when: t("home.comingToday"), sub: formatDayMonth(cal.asOf, lang),
    text: t("home.comingOut", { count: away, out: formatNumber(away, lang),
      leave: formatNumber(day.leave, lang) }),
    href: areaHref({ data, state }, "time.today") ?? hrefOf("home") },
  ...later];
  return (
    <section className={s.col} aria-labelledby="up-title">
      <header className={s.head}>
        <h2 id="up-title" className={s.title}>{t("home.comingTitle")}</h2>
      </header>
      <ul className={s.rows}>
        {rows.map((r) => (
          <li key={r.key} className={s.row}>
            <a className={`${s.rowLink} ${s.timeline}`} href={r.href}>
              <span className={s.when}>
                <span>{r.when}</span>
                {r.sub !== "" && <span className={s.who}>{r.sub}</span>}
              </span>
              <span className={s.what}>{r.text}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
