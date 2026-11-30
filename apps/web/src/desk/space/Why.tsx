import { Fragment, type ReactNode } from "react";
import type { Fils } from "@payroll/engine";
import b from "../../ui/button.module.css";
import { Drawer } from "../../ui/Drawer";
import { Money } from "../../ui/Money";
import type { Line } from "./model";
import type { Say } from "./words";

/** The words of a line, with its amounts drawn as masked figures. */
function nodes(text: string, money: Record<string, Fils> | undefined)
  : ReactNode[] {
  return text.split(/(\{\w+\})/g).map((part, i) => {
    const name = /^\{(\w+)\}$/.exec(part)?.[1];
    const m = name === undefined ? undefined : money?.[name];
    return m === undefined ? <Fragment key={i}>{part}</Fragment>
      : <Money key={i} value={m} size="sm" />;
  });
}

/** The "Why this figure" control beside a figure. */
export function WhyButton(p: { say: Say; fig: string; onOpen(): void }) {
  return (
    <button type="button" className={`${b.btn} ${b.secondary}`}
      aria-label={p.say("w.btnFor", { fig: p.fig })} onClick={p.onOpen}>
      {p.say("w.btn")}
    </button>
  );
}

export interface Open { fig: string; lines: readonly Line[] }

/** The drawer: the inputs, the rule and the arithmetic, line by line. */
export function WhyDrawer(p: { say: Say; open: Open | null;
  onClose(): void }) {
  const o = p.open;
  return (
    <Drawer open={o !== null} onClose={p.onClose}
      title={p.say("w.title", { fig: o?.fig ?? "" })}
      lede={p.say("w.lede")}>
      {o !== null && (
        <ol>
          {o.lines.map((l, i) => (
            <li key={i}>{nodes(p.say(l.key, l.vars), l.fils)}</li>))}
        </ol>)}
    </Drawer>
  );
}
