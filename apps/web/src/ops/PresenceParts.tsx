import type { ReactNode } from "react";
import type { LucideIcon } from "../ui/kit/icons";
import { StatTile, StatusChip, type KitTone } from "../ui/kit";
import { useLocale } from "../i18n/LocaleProvider";
import { PRESENCE } from "./parts";
import type { Presence } from "./model";
import k from "./PresenceParts.module.css";

type Tone = (typeof PRESENCE)[Presence][1];

const KIT_TONE: Record<Tone, KitTone> = { ok: "positive", warn: "attention",
  danger: "critical", neutral: "neutral", done: "neutral", info: "info" };

/** A person's presence today as a kit status chip. */
export function PresenceChip(p: { presence: Presence }) {
  const { t } = useLocale();
  const [w, tone] = PRESENCE[p.presence];
  return <StatusChip tone={KIT_TONE[tone]}>{t(w)}</StatusChip>;
}

/** One figure in the tile row; `onClick` makes it a filter button. */
export interface TileItem {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tone?: "warn" | "stop" | undefined;
  pressed?: boolean;
  onClick?: () => void;
}

const TILE_TONE = { warn: "attention", stop: "critical" } as const;

/** The figures row: a StatTile each, in a named group. */
export function Tiles(p: { label: string; items: TileItem[] }) {
  return (
    <div role="group" aria-label={p.label} className={k.tiles}>
      {p.items.map((x) => (
        <StatTile key={x.label} label={x.label} icon={x.icon}
          tone={x.tone === undefined ? "accent" : TILE_TONE[x.tone]}
          value={x.onClick === undefined ? x.value : (
            <button type="button" className={k.tileBtn}
              aria-pressed={x.pressed === true} onClick={x.onClick}>
              {x.value}</button>
          )} />
      ))}
    </div>
  );
}
