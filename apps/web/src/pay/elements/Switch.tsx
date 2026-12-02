import type { ReactNode } from "react";
import { Card } from "../../ui/kit";
import { useToast } from "../../ui/Toast";
import { settingOf } from "./model";
import type { El } from "./useEl";
import type { WordKey } from "./words";
import b from "../../ui/button.module.css";
import s from "./elements.module.css";

/**
 * One of the two switches (next run, contribution lines). Saving makes
 * a new version of both; the old ones stay. Only HR saves.
 */
export function Switch(p: { o: El; which: "useInNextRun" | "showContrib";
  label: WordKey; onText: ReactNode; offText: ReactNode }) {
  const { o } = p;
  const toast = useToast();
  const now = settingOf(o.state);
  const on = now[p.which];
  const last = o.state.payElements.settings.at(-1);
  return (
    <Card variant="flat" as="section" pad="md" container
      ariaLabel={o.say(p.label)}>
      <div className={s.switchRow}>
        <strong>{o.say(p.label)}</strong>
        {o.canEdit ? (
          <button type="button" aria-pressed={on}
            className={`${b.btn} ${on ? b.secondary : b.primary}`}
            onClick={() => {
              o.act({ type: "pel-setting", ...now, [p.which]: !on,
                by: o.me, on: o.stamp() });
              toast.show(o.say("toast.setting"));
            }}>{o.say(on ? "act.off" : "act.on")}</button>
        ) : <span className={s.muted}>{o.say("set.hrOnly")}</span>}
      </div>
      <p>{on ? p.onText : p.offText}</p>
      <p className={s.muted}>{last === undefined ? o.say("set.never")
        : o.say("set.version", { n: last.version, name: o.who(last.by),
          date: o.day(last.on) })}</p>
    </Card>
  );
}
