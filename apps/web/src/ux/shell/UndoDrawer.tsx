import { useEffect, useRef, useState } from "react";
import { personFor } from "../../demo/time-off";
import { reduce, useDemo } from "../../demo/state";
import { Drawer } from "../../ui/Drawer";
import { OPEN_UNDO } from "./bus";
import { isChord } from "./focus";
import {
  agoOf,
  batchEntry,
  canRoll,
  historyOf,
  planBatch,
} from "./history";
import { useWords } from "./words";
import s from "./UndoDrawer.module.css";

const TICK_MS = 30000;

/**
 * The undo history (U18): the person's recent steps in plain
 * sentences with a time ago, select several, a confirm step, then the
 * batch is rolled back newest first. Each undo writes its own audit
 * line (the store does that) and the batch writes one more. A step
 * with no undo says why. Opened from the person menu, the palette and
 * Alt+Shift+U.
 */
export function UndoDrawer() {
  const say = useWords();
  const { data, state, dispatch } = useDemo();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [, tick] = useState(0);
  // When each line was first seen (null: it was there at load).
  const seen = useRef<Map<number, number | null>>(new Map());
  const loaded = useRef(false);
  useEffect(() => {
    const first = !loaded.current;
    loaded.current = true;
    state.auditAdded.forEach((_e, i) => {
      if (!seen.current.has(i)) {
        seen.current.set(i, first ? null : performance.now());
      }
    });
  }, [state.auditAdded]);
  useEffect(() => {
    const ask = (): void => setOpen(true);
    const key = (e: KeyboardEvent): void => {
      if (isChord(e, "KeyU")) {
        e.preventDefault();
        setOpen(true);
      }
    };
    addEventListener(OPEN_UNDO, ask);
    addEventListener("keydown", key);
    return () => {
      removeEventListener(OPEN_UNDO, ask);
      removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    if (!open) return undefined;
    const h = setInterval(() => tick((n) => n + 1), TICK_MS);
    return () => clearInterval(h);
  }, [open]);
  const meId = state.meId ?? personFor(data, state.role);
  const name = data.employee(meId).name.en;
  const items = historyOf(state.auditAdded, state, { id: meId, name },
    say("undo.you"));
  const now = performance.now();
  const close = (): void => {
    setOpen(false);
    setConfirming(false);
    setPicked(new Set());
  };
  const toggle = (key: string): void => {
    setResult(null);
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });
  };
  const run = (): void => {
    const plan = planBatch(state, items, picked, reduce);
    plan.run.forEach((a) => dispatch(a));
    if (plan.run.length > 0) {
      dispatch({ type: "audit-append", entry: batchEntry(name, meId,
        data.payCalendar().asOf, plan.run.length) });
    }
    setResult(say("undo.result", { n: plan.run.length,
      total: picked.size }) + (plan.skipped > 0 ? " " +
      say("undo.resultSkipped", { n: plan.skipped }) : ""));
    setConfirming(false);
    setPicked(new Set());
  };
  return (
    <Drawer open={open} onClose={close} title={say("undo.title")}
      lede={say("undo.lede")}>
      {items.length === 0 ? (
        <p className={s.none}>{say("undo.none")}</p>
      ) : (
        <ul className={s.list}>
          {items.map((x) => {
            const at = seen.current.get(x.index);
            const ago = agoOf(at === undefined || at === null ? null
              : now - at);
            const can = canRoll(x);
            const id = `undo-${x.index}`;
            return (
              <li key={x.key} className={s.row}>
                <input type="checkbox" id={id} className={s.check}
                  checked={picked.has(x.key)} disabled={!can}
                  aria-label={say("undo.select", { what: x.sentence })}
                  aria-describedby={`${id}-note`}
                  onChange={() => toggle(x.key)} />
                <label htmlFor={id} className={s.text}>
                  <span className={s.sentence}>{x.sentence}</span>
                  <span className={s.when}>{say(ago.key, { n: ago.n })}</span>
                  <span className={s.why} id={`${id}-note`}>
                    {x.undone ? say("undo.undone")
                      : x.why === null ? "" : say("undo.cannot",
                        { why: say(x.why) })}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
      <p className={s.rule}>{say("undo.rule")}</p>
      {result !== null && (
        <p className={s.result} role="status">{result}</p>
      )}
      {items.length > 0 && (
        <div className={s.foot}>
          {confirming ? (
            <div className={s.confirm} role="group"
              aria-labelledby="undo-confirm-title">
              <h3 className={s.confirmTitle} id="undo-confirm-title">
                {say("undo.confirmTitle", { n: picked.size })}</h3>
              <p className={s.confirmBody}>{say("undo.confirmBody")}</p>
              <div className={s.actions}>
                <button type="button" className={s.btn} data-primary="true"
                  autoFocus onClick={run}>{say("undo.confirmGo")}</button>
                <button type="button" className={s.btn}
                  onClick={() => setConfirming(false)}>
                  {say("undo.confirmKeep")}</button>
              </div>
            </div>
          ) : (
            <button type="button" className={s.btn} data-primary="true"
              disabled={picked.size === 0}
              title={picked.size === 0 ? say("undo.pick") : undefined}
              onClick={() => setConfirming(true)}>
              {say("undo.roll", { n: picked.size })}
            </button>
          )}
        </div>
      )}
    </Drawer>
  );
}
