import { Outside } from "../shell/Outside";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Button, buttonClass } from "../ui/Button";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Empty, PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import s from "./Switches.module.css";
import { HIREPLUS_IDS } from "./mirror";
import { FEATURE, pick, W } from "./words";

/**
 * `#/hire-extras`: the six optional hiring features and their switches,
 * with a change log and an undo. HR and the General manager flip them;
 * everyone else who can open Setup only reads. Off by default.
 */
export function HirePlusSwitches() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  if (state.role !== "hr" && state.role !== "gm") return <Outside />;
  const may = (state.role === "hr" || state.role === "gm") &&
    !state.readOnly;
  const flip = (feature: (typeof HIREPLUS_IDS)[number], on: boolean) =>
    dispatch({ type: "hireplus-switch", feature, on, by: personFor(data,
      state.role), role: state.role, at: data.people.asOf });
  return (
    <div className={t.page}>
      <PageHead title={pick(W.title, lang)} lede={pick(W.lede, lang)} />
      {!may && <p className={s.note}>{pick(W.readOnly, lang)}</p>}
      <Card pad="none" container className={s.card}>
        <ul className={s.list} aria-label={pick(W.title, lang)}>
          {HIREPLUS_IDS.map((id) => {
            const on = state.hireOn[id];
            const f = FEATURE[id];
            return (
              <li key={id} className={s.row} data-feature={id}>
                <div className={s.text}>
                  <h2 className={s.h2}>{pick(f.title, lang)}</h2>
                  <p className={s.muted}>{pick(f.what, lang)}</p>
                  <StatusChip tone={on ? "positive" : "neutral"} quiet>
                    {pick(on ? W.on : W.off, lang)}</StatusChip>
                </div>
                <div className={s.actions}>
                  {on && <a className={buttonClass("quiet")}
                    href={f.href}>{pick(W.open, lang)}</a>}
                  {may && <Button variant={on ? "secondary" : "primary"}
                    onClick={() => flip(id, !on)}>
                    {pick(on ? W.turnOff : W.turnOn, lang)}</Button>}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
      <Card as="section" labelledBy="hp-log" pad="md" container>
        <SectionHeader level={2} id="hp-log" title={pick(W.log, lang)} />
        {state.hireLog.length === 0 ? (
          <Empty compact title={pick(W.none, lang)} />
        ) : (
          <ul className={s.log}>
            {state.hireLog.map((e) => (
              <li key={e.id} className={s.logRow}>
                <span>{formatDate(e.at, lang)}: {data.employee(e.by).name[
                  lang]}, {pick(FEATURE[e.feature].title, lang)} {pick(
                  e.on ? W.switchedOn : W.switchedOff, lang)}
                {e.undone ? ` (${pick(W.undone, lang)})` : ""}</span>
                {may && !e.undone && (
                  <Button variant="quiet"
                    onClick={() => dispatch({ type: "hireplus-switch-undo",
                      id: e.id })}>{pick(W.undo, lang)}</Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
