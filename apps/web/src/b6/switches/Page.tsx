import type { ReactNode } from "react";
import { meOf } from "../../clock/model";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import type { Lang } from "../../i18n/types";
import { useLocale } from "../../i18n/LocaleProvider";
import { mileageOf } from "../../mileage/state";
import { Outside } from "../../shell/Outside";
import { Button } from "../../ui/Button";
import { PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import s from "../../talentx/switch/switch.module.css";
import { type Pair, pick, W } from "./words";

function Toggle(p: { on: boolean; lang: Lang; disabled: boolean;
  onClick: () => void }) {
  return (
    <Button variant={p.on ? "secondary" : "primary"}
      disabled={p.disabled} aria-pressed={p.on} onClick={p.onClick}>
      {pick(p.on ? W.turnOff : W.turnOn, p.lang)}</Button>
  );
}

function Row(p: { id: string; title: Pair; what: Pair; on: boolean;
  lang: Lang; children: ReactNode; sub?: ReactNode }) {
  return (
    <li className={s.row} data-feature={p.id}>
      <div className={s.text}>
        <h2 className={s.h2}>{pick(p.title, p.lang)}</h2>
        <p className={s.muted}>{pick(p.what, p.lang)}</p>
        <p className={s.state}>{pick(p.on ? W.on : W.off, p.lang)}</p>
      </div>
      <div className={s.actions}>{p.children}</div>
      {p.sub}
    </li>
  );
}

/**
 * `#/b6`: the four B6 time features and their switches. HR and the
 * General manager flip them; everyone else never sees this page. Each
 * switch dispatches the feature's own action, so each keeps its audit.
 */
export function Page() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  if (state.role !== "hr" && state.role !== "gm") return <Outside />;
  const may = !state.readOnly;
  const by = meOf(data, state);
  const perKmFils = mileageOf(state).perKmFils;
  const streaks = state.streakOn;
  const board = state.boardOn;
  const btn = (on: boolean, next: (v: boolean) => void,
    disabled = false): ReactNode => may
    ? <Toggle on={on} lang={lang} disabled={disabled}
      onClick={() => next(!on)} /> : null;
  return (
    <div className={t.page}>
      <PageHead title={pick(W.title, lang)} lede={pick(W.lede, lang)} />
      {!may && <p className={s.note}>{pick(W.readOnly, lang)}</p>}
      <ul className={s.list} aria-label={pick(W.title, lang)}>
        <Row id="readers" title={W.readers.title} what={W.readers.what}
          on={state.readerSync.on} lang={lang}>
          {btn(state.readerSync.on, (v) => dispatch({ type: "rs-switch",
            on: v, by: personFor(data, state.role), role: state.role }))}
        </Row>
        <Row id="location" title={W.location.title}
          what={W.location.what} on={state.locTrail.companyOn} lang={lang}>
          {btn(state.locTrail.companyOn, (v) => dispatch({
            type: "lt-company", on: v, date: data.payCalendar().asOf }))}
        </Row>
        <Row id="mileage" title={W.mileage.title} what={W.mileage.what}
          on={mileageOf(state).enabled} lang={lang}>
          {btn(mileageOf(state).enabled, (v) => dispatch({
            type: "mileage-save", by: personFor(data, state.role),
            on: data.people.asOf, enabled: v, perKmFils }))}
        </Row>
        <Row id="streaks" title={W.streaks.title} what={W.streaks.what}
          on={streaks} lang={lang}
          sub={
            <div className={s.row} data-feature="board">
              <div className={s.text}>
                <h3 className={s.h2}>{pick(W.board.title, lang)}</h3>
                <p className={s.muted}>{pick(W.board.what, lang)}</p>
                <p className={s.state}>{pick(board ? W.on : W.off, lang)}
                  {!streaks && <span className={s.muted}>
                    {" "}{pick(W.boardNeeds, lang)}</span>}</p>
              </div>
              <div className={s.actions}>
                {btn(board, (v) => dispatch({ type: "streak-board", on: v,
                  by }), !streaks)}
              </div>
            </div>
          }>
          {btn(streaks, (v) => dispatch({ type: "streak-view", on: v,
            by }))}
        </Row>
      </ul>
    </div>
  );
}
