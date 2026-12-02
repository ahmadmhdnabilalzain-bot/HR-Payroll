import { useState, type ReactNode } from "react";
import s from "./accountant.module.css";

/** One tab: its label and the panel it opens. */
export interface WorkTab {
  id: string;
  label: string;
  render(): ReactNode;
}

/**
 * The page's tabs (Visual v2): a track of buttons, the chosen one
 * lifted, each opening its panel (role tab and tabpanel, linked by id).
 * The first tab is open until another is chosen.
 */
export function Tabs(p: { tabs: WorkTab[] }) {
  const [at, setAt] = useState<string | null>(null);
  const cur = p.tabs.find((x) => x.id === at) ?? p.tabs[0];
  return (
    <div className={s.stack}>
      <div className={s.tabs} role="tablist">
        {p.tabs.map((x) => (
          <button key={x.id} type="button" role="tab" id={`tab-${x.id}`}
            className={s.tab} aria-selected={x.id === cur?.id}
            aria-controls={`tabpanel-${x.id}`}
            onClick={() => setAt(x.id)}>{x.label}</button>
        ))}
      </div>
      {cur !== undefined && (
        <div role="tabpanel" id={`tabpanel-${cur.id}`}
          aria-labelledby={`tab-${cur.id}`} className={s.stack}>
          {cur.render()}
        </div>
      )}
    </div>
  );
}
