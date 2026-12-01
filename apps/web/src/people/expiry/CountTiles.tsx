import type { ReactNode } from "react";
import { Card, IconChip } from "../../ui/kit";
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

/** A feed's counts as a row of stat tiles (two to a row on a phone). */
export function CountTiles(p: { label: string; items: CountItem[] }) {
  return (
    <ul className={s.tiles} aria-label={p.label}>
      {p.items.map((c) => (
        <li key={c.label}>
          <Card pad="md">
            <div className={s.tile}>
              <IconChip icon={c.icon} tone={c.tone} size={28} />
              <span className={s.tileText}>{c.label}{" "}
                <strong>{c.value}</strong></span>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
