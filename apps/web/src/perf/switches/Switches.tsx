import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Button, buttonClass } from "../../ui/Button";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import { Empty, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { PERF_IDS, type PerfId } from "./mirror";
import s from "./switches.module.css";
import { FEATURE, pick, W } from "./words";

/**
 * `#/perf-extras`: the four optional performance features and their
 * switches, with a change log and an undo. HR and the General manager
 * flip them; everyone else who can open Setup only reads. Off by
 * default, so nothing of the four shows until a person turns it on.
 */
export function PerfSwitches() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const may = (state.role === "hr" || state.role === "gm") &&
    !state.readOnly;
  const flip = (feature: PerfId, on: boolean) =>
    dispatch({ type: "perf-switch", feature, on,
      by: personFor(data, state.role), role: state.role,
      at: data.people.asOf });
  return (
    <div className={t.page}>
      <PageHead title={pick(W.title, lang)} lede={pick(W.lede, lang)} />
      {!may && <p className={s.note}>{pick(W.readOnly, lang)}</p>}
      <ul className={s.list} aria-label={pick(W.title, lang)}>
        {PERF_IDS.map((id) => {
          const on = state.perfOn[id];
          const f = FEATURE[id];
          return (
            <li key={id} data-feature={id}>
              <Card container pad="md">
                <SectionHeader id={`pf-${id}`}
                  title={pick(f.title, lang)} />
                <div className={s.body}>
                  <p className={s.muted}>{pick(f.what, lang)}</p>
                  <p className={s.state}>
                    <StatusChip tone={on ? "positive" : "neutral"}>
                      {pick(on ? W.on : W.off, lang)}</StatusChip>
                  </p>
                </div>
                <div className={s.actions}>
                  {on && <a className={buttonClass("quiet")} href={f.href}>
                    {pick(W.open, lang)}</a>}
                  {may && <Button variant={on ? "secondary" : "primary"}
                    onClick={() => flip(id, !on)}>
                    {pick(on ? W.turnOff : W.turnOn, lang)}</Button>}
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
      <Card as="section" labelledBy="pf-log" pad="md" container>
        <SectionHeader id="pf-log" title={pick(W.log, lang)} />
        {state.perfLog.length === 0 ? (
          <Empty compact title={pick(W.none, lang)} />
        ) : (
          <ul className={s.log}>
            {state.perfLog.map((e) => (
              <li key={e.id} className={s.logRow}>
                <span>{formatDate(e.at, lang)}: {data.employee(e.by).name[
                  lang]}, {pick(FEATURE[e.feature].title, lang)} {pick(
                  e.on ? W.switchedOn : W.switchedOff, lang)}
                {e.undone ? ` (${pick(W.undone, lang)})` : ""}</span>
                {may && !e.undone && (
                  <Button variant="quiet"
                    onClick={() => dispatch({ type: "perf-switch-undo",
                      id: e.id, role: state.role })}>{pick(W.undo, lang)}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
