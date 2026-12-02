import { useState } from "react";
import { useDemo } from "../demo/state";
import { actorOf } from "../setup/rules/actor";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { Drawer } from "../ui/Drawer";
import { Empty, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import type { ViewProps } from "../kernel/ui";
import {
  ACTIONS,
  BOUNDS,
  clockText,
  inBounds,
  type ActionId,
  type SecondStepConfig,
} from "./rules";
import { say as sayIn, useWords, type Vars, type WordKey }
  from "./words";
import { useLocale } from "../i18n/LocaleProvider";
import s from "./second-step.module.css";
import tpl from "../ui/templates/templates.module.css";

type NumKey = "windowMin" | "maxAttempts" | "lockMin";
const NUMS: readonly { key: NumKey; word: WordKey; why: WordKey }[] = [
  { key: "windowMin", word: "windowLabel", why: "exWindow" },
  { key: "maxAttempts", word: "attemptsLabel", why: "exAttempts" },
  { key: "lockMin", word: "lockLabel", why: "exLock" },
];

/** `#/second-step`: the second step setting, its clock and its log. */
export function SecondStepPage(_p: ViewProps) {
  const say = useWords();
  const { lang } = useLocale();
  const both = (key: WordKey, vars: Vars = {}) =>
    ({ en: sayIn("en", key, vars), ar: sayIn("ar", key, vars) });
  const toast = useToast();
  const { data, state, dispatch } = useDemo();
  const actor = actorOf(data, state);
  const canEdit = state.role === "hr" || state.role === "gm";
  const cfg = state.secondStepConfig;
  const [why, setWhy] = useState<WordKey | null>(null);
  const stamp = { who: actor.who, role: actor.role, on: actor.on };
  const save = (config: SecondStepConfig,
    what: { en: string; ar: string }): void => {
    dispatch({ type: "second-step-config", config, stamp, what });
    toast.show(say("saved"));
  };
  const toggleAction = (id: ActionId): void => {
    const on = !cfg.required.includes(id);
    const required = on ? [...cfg.required, id]
      : cfg.required.filter((x) => x !== id);
    const w = (l: "en" | "ar") => sayIn(l, "cfgAction", {
      action: sayIn(l, `a.${id}`),
      state: sayIn(l, on ? "stateAsks" : "stateNoAsk") });
    save({ ...cfg, required }, { en: w("en"), ar: w("ar") });
  };
  return (
    <div className={`${tpl.page} ${s.page}`}>
      <PageHead title={say("title")} lede={say("lede")} />
      <p className={s.note}>{say("testNote")}</p>
      {!canEdit && <p className={s.note}>{say("readOnly")}</p>}
      <Card as="section" labelledBy="ss-on" pad="md" className={s.block}>
        <SectionHeader level={2} id="ss-on" title={say("switchLabel")} />
        <label className={s.check}>
          <input type="checkbox" checked={cfg.enabled} disabled={!canEdit}
            onChange={() => save({ ...cfg, enabled: !cfg.enabled },
              both(cfg.enabled ? "cfgOff" : "cfgOn"))} />
          <span>{say(cfg.enabled ? "on" : "off")}</span>
        </label>
        <p className={s.note}>{say(cfg.enabled ? "onNote" : "offNote")}</p>
      </Card>
      <Card as="section" labelledBy="ss-acts" pad="md" className={s.block}>
        <SectionHeader level={2} id="ss-acts"
          title={say("actionsTitle")} />
        <ul className={s.list}>
          {ACTIONS.map((a) => (
            <li key={a.id} className={s.item}>
              {a.wired ? (
                <label className={s.check}>
                  <input type="checkbox" disabled={!canEdit}
                    checked={cfg.required.includes(a.id)}
                    onChange={() => toggleAction(a.id)} />
                  <span>{say(`a.${a.id}`)}</span>
                </label>
              ) : (
                <>
                  <span>{say(`a.${a.id}`)}</span>
                  <p className={s.note}>{say("serverAlways")}</p>
                </>
              )}
              <p className={s.note} dir="ltr">
                {say("routes", { routes: a.routes.join(", ") })}</p>
            </li>
          ))}
        </ul>
      </Card>
      <Card as="section" labelledBy="ss-nums" pad="md" className={s.block}>
        <SectionHeader level={2} id="ss-nums" title={say("numsTitle")} />
        {NUMS.map((n) => (
          <NumberField key={n.key} k={n.key} label={say(n.word)}
            value={cfg[n.key]} canEdit={canEdit}
            onExplain={() => setWhy(n.why)}
            onSave={(v) => save({ ...cfg, [n.key]: v },
              { en: sayIn("en", "cfgNumber", { n: v,
                label: sayIn("en", n.word) }),
              ar: sayIn("ar", "cfgNumber", { n: v,
                label: sayIn("ar", n.word) }) })} />
        ))}
      </Card>
      <Card as="section" labelledBy="ss-clock" pad="md" className={s.block}>
        <SectionHeader level={2} id="ss-clock" title={say("clockTitle")} />
        <p>{say("clockNow", { time: clockText(state.secondStepClock) })}</p>
        <div className={s.row}>
          {[5, 15].map((n) => (
            <button key={n} type="button"
              className={`${b.btn} ${b.secondary} ${s.tap}`}
              onClick={() => {
                dispatch({ type: "second-step-tick", minutes: n, stamp });
                toast.show(say("clockMoved"));
              }}>{say("clockMove", { n })}</button>
          ))}
        </div>
      </Card>
      <Card as="section" labelledBy="ss-log" pad="md" informational
        className={s.block}>
        <SectionHeader level={2} id="ss-log" title={say("logTitle")} />
        {state.secondStepLog.length === 0
          ? <Empty compact title={say("logEmpty")} /> : (
            <ul className={s.list}>
              {[...state.secondStepLog].reverse().map((e) => (
                <li key={e.id} className={s.item}>
                  {say("logRow", { who: e.who, role: e.role,
                    outcome: say(`o.${e.outcome}`),
                    action: say(`a.${e.action}`),
                    time: clockText(e.atMin) })}
                </li>
              ))}
            </ul>
          )}
      </Card>
      <Card as="section" labelledBy="ss-chg" pad="md" informational
        className={s.block}>
        <SectionHeader level={2} id="ss-chg" title={say("changesTitle")} />
        {state.secondStepChanges.length === 0
          ? <Empty compact title={say("changesEmpty")} /> : (
            <ul className={s.list}>
              {state.secondStepChanges.map((c) => (
                <li key={c.id} className={s.item}>
                  {say("changeRow", { who: c.who, role: c.role,
                    time: clockText(c.atMin), what: c.what[lang] })}
                </li>
              ))}
            </ul>
          )}
      </Card>
      <Drawer open={why !== null} onClose={() => setWhy(null)}
        title={say("explainWindow")}>
        {why !== null && <p>{say(why)}</p>}
      </Drawer>
    </div>
  );
}

function NumberField(p: { k: NumKey; label: string; value: number;
  canEdit: boolean; onExplain(): void; onSave(v: number): void }) {
  const say = useWords();
  const [text, setText] = useState(String(p.value));
  const [error, setError] = useState<string | null>(null);
  const [min, max] = BOUNDS[p.k];
  const id = `ss-${p.k}`;
  return (
    <div className={s.field}>
      <label htmlFor={id}>{p.label}</label>
      <div className={s.row}>
        <input id={id} className={s.num} inputMode="numeric" dir="ltr"
          value={text} disabled={!p.canEdit}
          aria-describedby={`${id}-h`}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }} />
        {p.canEdit && (
          <button type="button" className={`${b.btn} ${b.primary} ${s.tap}`}
            onClick={() => {
              const n = Number(text.trim());
              if (!inBounds(p.k, n)) {
                setError(say("badNumber", { min, max }));
              } else if (n !== p.value) p.onSave(n);
            }}>{say("saveLimit")}</button>
        )}
        <button type="button" className={`${b.btn} ${b.quiet} ${s.tap}`}
          aria-label={`${say("explain")}: ${p.label}`}
          onClick={p.onExplain}>{say("explain")}</button>
      </div>
      <p id={`${id}-h`} className={s.note}>{say("range", { min, max })}</p>
      {error !== null && <p role="alert" className={s.err}>{error}</p>}
    </div>
  );
}
