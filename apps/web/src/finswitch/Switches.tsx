import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import { Card, IconChip, SectionHeader, StatusChip } from "../ui/kit";
import {
  FileText,
  Receipt,
  Wallet,
  type LucideIcon,
} from "../ui/kit/icons";
import type { KitHue } from "../ui/kit/tone";
import { Empty, PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { FIN_FEATURES, type FinFeature } from "./mirror";
import s from "./Switches.module.css";
import { FEATURE, pick, W } from "./words";

/** The icon and the decorative hue of each feature's row. */
const LOOK: Record<FinFeature, { icon: LucideIcon; hue: KitHue }> = {
  connectors: { icon: Wallet, hue: "blue" },
  filedrop: { icon: FileText, hue: "ochre" },
  einvx: { icon: Receipt, hue: "viridian" },
};

/**
 * `#/fin-switch`: the three optional finance features and their switches,
 * with a change log and an undo. HR and the General manager flip them;
 * everyone else who can open Setup only reads. Off by default.
 */
export function Switches() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const may = (state.role === "hr" || state.role === "gm") &&
    !state.readOnly;
  const flip = (feature: FinFeature, on: boolean) =>
    dispatch({ type: "fin-switch", feature, on, by: personFor(data,
      state.role), role: state.role, at: data.people.asOf });
  return (
    <div className={t.page}>
      <PageHead title={pick(W.title, lang)} lede={pick(W.lede, lang)} />
      {!may && <p className={s.note}>{pick(W.readOnly, lang)}</p>}
      <Card container pad="none">
        <ul className={s.list} aria-label={pick(W.title, lang)}>
          {FIN_FEATURES.map((id) => {
            const on = state.finOn[id];
            const f = FEATURE[id];
            const look = LOOK[id];
            return (
              <li key={id} className={s.row} data-feature={id}>
                <IconChip icon={look.icon} hue={look.hue} size={44} />
                <div className={s.text}>
                  <h2 className={s.title}>{pick(f.title, lang)}</h2>
                  <p className={s.what}>{pick(f.what, lang)}</p>
                  <StatusChip tone={on ? "positive" : "neutral"}>
                    {pick(on ? W.on : W.off, lang)}</StatusChip>
                </div>
                <div className={s.actions}>
                  {may && <Button variant={on ? "secondary" : "primary"}
                    onClick={() => flip(id, !on)}>
                    {pick(on ? W.turnOff : W.turnOn, lang)}</Button>}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
      <Card as="section" labelledBy="fin-log" pad="md" container>
        <SectionHeader id="fin-log" title={pick(W.log, lang)} />
        {state.finLog.length === 0 ? (
          <Empty compact title={pick(W.none, lang)} />
        ) : (
          <ul className={s.log}>
            {state.finLog.map((e) => (
              <li key={e.id} className={s.logRow}>
                <span className={s.logText}>{formatDate(e.at, lang)}: {
                  data.employee(e.by).name[lang]}, {pick(
                  FEATURE[e.feature].title, lang)} {pick(
                  e.on ? W.switchedOn : W.switchedOff, lang)}
                {e.undone ? ` (${pick(W.undone, lang)})` : ""}</span>
                {may && !e.undone && (
                  <Button variant="quiet"
                    onClick={() => dispatch({ type: "fin-switch-undo",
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
