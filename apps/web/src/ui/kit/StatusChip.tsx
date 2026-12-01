import type { ReactNode } from "react";
import {
  CheckCircle2, CircleDashed, Info, OctagonAlert, Star, TriangleAlert,
  type LucideIcon,
} from "./icons";
import { KitIcon } from "./KitIcon";
import s from "./kit.module.css";
import type { KitTone } from "./tone";

/** Each tone has its own shape as well as its colour. */
const MARK: Record<KitTone, LucideIcon> = { positive: CheckCircle2,
  attention: TriangleAlert, critical: OctagonAlert, info: Info,
  neutral: CircleDashed, accent: Star };

/**
 * A status as an icon and a word on the tone's tint (Visual v2).
 * Never colour alone: the word is the status, the icon's shape
 * repeats it, the colour only helps. `quiet` drops the capsule (icon
 * and word only, for a dense row); `icon` replaces the tone's own
 * mark.
 */
export function StatusChip(p: {
  tone: KitTone;
  children: ReactNode;
  icon?: LucideIcon | undefined;
  size?: "sm" | "md" | undefined;
  quiet?: boolean | undefined;
  className?: string | undefined;
}) {
  return (
    <span className={`${s.status} ${s.tone} ${p.className ?? ""}`}
      data-tone={p.tone} data-size={p.size ?? "sm"}
      data-quiet={p.quiet === true ? "" : undefined}>
      <KitIcon icon={p.icon ?? MARK[p.tone]} size={14} />
      <span className={s.statusWord}>{p.children}</span>
    </span>
  );
}
