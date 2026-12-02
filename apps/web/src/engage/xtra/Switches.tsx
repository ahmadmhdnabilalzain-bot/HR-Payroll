import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { Empty, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { NotAvailable } from "../parts";
import { XTRA_IDS, type XtraId } from "./mirror";
import { pick, XTRA_TITLE, XTRA_W, XTRA_WHAT } from "./words";
import s from "../engage.module.css";
import x from "./xtra.module.css";

/**
 * The Setup section for the two Engagement extras: one switch each, with a
 * change log and an undo. HR and the General manager flip them; everyone
 * else who can open Setup only reads. Off by default.
 */
export function XtraSwitches() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  // The route itself refuses the other seats (the shell's guard does not
  // cover a one-segment route), so they get "Not available", not a page.
  if (state.role !== "hr" && state.role !== "gm") return <NotAvailable />;
  const may = !state.readOnly;
  const by = personFor(data, state.role);
  const flip = (feature: XtraId, on: boolean): void => {
    dispatch({ type: "xtra-switch", feature, on, by, role: state.role,
      at: data.people.asOf });
  };
  const name = (id: string): string => data.people.person(id)?.name[lang]
    ?? id;
  return (
    <div className={t.page}>
      <PageHead title={pick(XTRA_W.title, lang)}
        lede={pick(XTRA_W.lede, lang)} />
      {!may && <p className={s.muted}>{pick(XTRA_W.readOnly, lang)}</p>}
      <ul className={s.list} aria-label={pick(XTRA_W.title, lang)}>
        {XTRA_IDS.map((id) => {
          const on = state.xtraOn[id];
          return (
            <li key={id} data-feature={id}>
              <Card as="div" variant="flat" pad="md" className={x.stack}
                informational={!may} container={may}>
                <SectionHeader title={pick(XTRA_TITLE[id], lang)} />
                <p className={s.muted}>{pick(XTRA_WHAT[id], lang)}</p>
                <p className={s.meta}>{pick(on ? XTRA_W.on : XTRA_W.off,
                  lang)}</p>
                {may && (
                  <div className={s.actions}>
                    <button type="button"
                      className={`${b.btn} ${b.primary}`}
                      onClick={() => flip(id, !on)}>
                      {pick(on ? XTRA_W.turnOff : XTRA_W.turnOn, lang)}
                    </button>
                  </div>
                )}
              </Card>
            </li>
          );
        })}
      </ul>
      <Card as="section" labelledBy="xtra-log" pad="md">
        <SectionHeader id="xtra-log" title={pick(XTRA_W.log, lang)} />
        {state.xtraLog.length === 0
          ? <Empty title={pick(XTRA_W.noLog, lang)} />
          : (
            <ul className={s.list}>
              {state.xtraLog.map((e) => (
                <li key={e.id} data-edit={e.id}>
                <Card as="div" variant="flat" pad="md" className={x.stack}
                  informational={!may} container={may}>
                  <span>{pick(XTRA_TITLE[e.feature], lang)}{" — "}
                    {pick(e.on ? XTRA_W.on : XTRA_W.off, lang)}</span>
                  <span className={s.meta}>{name(e.by)}, {e.role}, {" "}
                    {formatDate(e.at, lang)}</span>
                  {e.undone ? <span className={s.meta}>
                    {pick(XTRA_W.undone, lang)}</span>
                    : may && (
                      <button type="button"
                        className={`${b.btn} ${b.secondary}`}
                        onClick={() => dispatch({ type:
                          "xtra-switch-undo", id: e.id, by,
                          role: state.role, at: data.people.asOf })}>
                        {pick(XTRA_W.undo, lang)}</button>)}
                </Card>
                </li>))}
            </ul>)}
      </Card>
    </div>
  );
}
