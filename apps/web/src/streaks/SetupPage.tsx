import { PageFoot, PageHead } from "../ui/templates";
import { Outside } from "../shell/Outside";
import { useDemo } from "../demo/state";
import { meOf } from "../clock/model";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { maySwitch } from "./state";
import s from "./streaks.module.css";
import tp from "../ui/templates/templates.module.css";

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
      <section className={tp.page}>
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
    <section className={tp.page}>
      <PageHead title={t("streaks.setupTitle")}
        lede={t("streaks.setupLede")} />
      <Card as="section" labelledBy="sw-streak" pad="md" container>
        <div className={s.stack}>
          <SectionHeader id="sw-streak" title={t("streaks.streakSwitch")} />
          <p className={s.muted}>{t("streaks.streakWhat")}</p>
          <p role="status" className={s.state} data-on={on}>
            <StatusChip tone={on ? "positive" : "neutral"}>
              {on ? t("streaks.on") : t("streaks.off")}</StatusChip></p>
          {may ? (
            <button type="button" className={`${b.btn} ${b.primary}`}
              aria-pressed={on}
              onClick={() => dispatch({ type: "streak-view", on: !on, by })}>
              {t("streaks.streakSwitch")}</button>
          ) : <p className={s.muted}>{t("streaks.readOnly")}</p>}
        </div>
      </Card>
      <Card as="section" labelledBy="sw-board" pad="md" container>
        <div className={s.stack}>
          <SectionHeader id="sw-board" title={t("streaks.boardSwitch")} />
          <p className={s.muted}>{t("streaks.boardWhat")}</p>
          <p role="status" className={s.state} data-on={board}>
            <StatusChip tone={board ? "positive" : "neutral"}>
              {board ? t("streaks.on") : t("streaks.off")}</StatusChip></p>
          {!on && <p className={s.muted}>{t("streaks.boardNeeds")}</p>}
          {may ? (
            <button type="button" className={`${b.btn} ${b.primary}`}
              aria-pressed={board} disabled={!on}
              onClick={() => dispatch({ type: "streak-board", on: !board,
                by })}>{t("streaks.boardSwitch")}</button>
          ) : <p className={s.muted}>{t("streaks.readOnly")}</p>}
        </div>
      </Card>
      <PageFoot />
    </section>
  );
}
