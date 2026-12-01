import { PageFoot, PageHead } from "../ui/templates";
import { Outside } from "../shell/Outside";
import { useDemo } from "../demo/state";
import { meOf } from "../clock/model";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { maySwitch } from "./state";
import s from "./streaks.module.css";

/**
 * `#/streaks/setup`: the two switches. HR and the General manager see
 * them; everyone else is turned away. The team switch only means
 * something while the streaks switch is on, so it is disabled until then.
 */
export function SetupPage() {
  const { data, state, dispatch } = useDemo();
  const { t } = useLocale();
  if (state.role !== "hr" && state.role !== "gm") {
    return (
      <section className={s.page}>
        <Outside />
        <PageFoot />
      </section>
    );
  }
  const may = maySwitch(state);
  const by = meOf(data, state);
  const on = state.streakOn;
  const board = state.boardOn;
  return (
    <section className={s.page}>
      <PageHead title={t("streaks.setupTitle")}
        lede={t("streaks.setupLede")} />
      <section className={s.card} aria-labelledby="sw-streak">
        <h2 id="sw-streak" className={s.h2}>{t("streaks.streakSwitch")}</h2>
        <p className={s.muted}>{t("streaks.streakWhat")}</p>
        <p role="status" className={s.state} data-on={on}>
          {on ? t("streaks.on") : t("streaks.off")}</p>
        {may ? (
          <button type="button" className={`${b.btn} ${b.primary}`}
            aria-pressed={on}
            onClick={() => dispatch({ type: "streak-view", on: !on, by })}>
            {t("streaks.streakSwitch")}</button>
        ) : <p className={s.muted}>{t("streaks.readOnly")}</p>}
      </section>
      <section className={s.card} aria-labelledby="sw-board">
        <h2 id="sw-board" className={s.h2}>{t("streaks.boardSwitch")}</h2>
        <p className={s.muted}>{t("streaks.boardWhat")}</p>
        <p role="status" className={s.state} data-on={board}>
          {board ? t("streaks.on") : t("streaks.off")}</p>
        {!on && <p className={s.muted}>{t("streaks.boardNeeds")}</p>}
        {may ? (
          <button type="button" className={`${b.btn} ${b.primary}`}
            aria-pressed={board} disabled={!on}
            onClick={() => dispatch({ type: "streak-board", on: !board,
              by })}>{t("streaks.boardSwitch")}</button>
        ) : <p className={s.muted}>{t("streaks.readOnly")}</p>}
      </section>
      <PageFoot />
    </section>
  );
}
