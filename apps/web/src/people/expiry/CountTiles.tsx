import type { ReactNode } from "react";
import { StatTile } from "../../ui/kit";
import type { LucideIcon } from "../../ui/kit/icons";
import type { KitTone } from "../../ui/kit/tone";
import s from "./expiry.module.css";

/** One count of a feed: its label, figure, icon and tone. */
export interface CountItem {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tone: KitTone;
}

/**
 * A feed's counts as a row of flat stat tiles (informational: the
 * figures only inform, two to a row on a phone).
 */
export function CountTiles(p: { label: string; items: CountItem[] }) {
  return (
    <ul className={s.tiles} aria-label={p.label}>
      {p.items.map((c) => (
        <li key={c.label}>
          <StatTile flat label={c.label} value={c.value} icon={c.icon}
            tone={c.tone} />
        </li>
      ))}
    </ul>
  );
}
