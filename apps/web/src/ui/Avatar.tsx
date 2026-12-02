import type { ReactNode } from "react";
import s from "./Avatar.module.css";

/** Two initials ("Jose Reyes" is "JR"; short particles are skipped). */
export function initialsOf(name: string): string {
  const w = name.split(" ").filter((x) => x.length > 2);
  const pick = w.length > 0 ? w : name.split(" ");
  return [pick[0], pick.length > 1 ? pick.at(-1) : undefined]
    .map((x) => x?.[0] ?? "").join("").toUpperCase();
}

/**
 * One of eight tints, always the same for a person: a small string
 * hash of the person's id (never of the name, so a rename keeps the
 * face).
 */
export function toneOf(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) {
    h = (h * 31 + id.charCodeAt(i)) >>> 0;
  }
  return (h % 8) + 1;
}

/** Pixel sizes (Visual v2) and the older names for four of them. */
export type AvatarSize = 24 | 32 | 40 | 64 | 96 | "xs" | "sm" | "md"
  | "lg";

/** Whether the person is in, away or out today. */
export type Presence = "in" | "away" | "out";

const PX: Record<AvatarSize, number> = { 24: 24, 32: 32, 40: 40, 64: 64,
  96: 96, xs: 24, sm: 28, md: 36, lg: 64 };

/**
 * A face for a person (Visual v2): the initials as a tinted monogram.
 * The tint and its own deep ink come from the palette families
 * (tokens --color-avatar-1 to 8 and --color-avatar-ink-1 to 8), picked
 * by the person's id so it never changes. `photo` is the slot for a
 * real picture later (an address of the person's own photo; never a
 * stock or generated face). `presence` adds a ring dot; give it
 * `presenceLabel` (a word) wherever the state is not also written
 * beside it. Without that the avatar is decorative: the name always
 * sits beside it, so it is hidden from screen readers.
 */
export function Avatar(p: { id: string; name: string; size?: AvatarSize;
  photo?: string | undefined; presence?: Presence | undefined;
  presenceLabel?: string | undefined;
  className?: string | undefined }) {
  const px = PX[p.size ?? "md"];
  return (
    <span className={`${s.avatar} ${p.className ?? ""}`}
      data-px={px} data-tone={toneOf(p.id)} data-face=""
      aria-hidden={p.presenceLabel === undefined ? "true" : undefined}>
      {p.photo !== undefined
        ? <img className={s.photo} src={p.photo} alt="" />
        : <span aria-hidden="true">{initialsOf(p.name)}</span>}
      {p.presence !== undefined && (
        <span className={s.presence} data-presence={p.presence}>
          {p.presenceLabel !== undefined && (
            <span className="visually-hidden">{p.presenceLabel}</span>
          )}
        </span>
      )}
    </span>
  );
}

/**
 * A stack of faces for a group (a team, who is out today): the first
 * `max` overlap, the rest fold into a "+N" chip. `more` is the words
 * for the chip's accessible name (the caller's own sentence, with the
 * count in it); the faces themselves stay decorative.
 */
export function AvatarStack(p: {
  people: readonly { id: string; name: string; photo?: string }[];
  max?: number; size?: AvatarSize; more?: (n: number) => ReactNode;
  className?: string }) {
  const max = p.max ?? 4;
  const shown = p.people.slice(0, max);
  const rest = p.people.length - shown.length;
  const size = p.size ?? 32;
  return (
    <span className={`${s.stack} ${p.className ?? ""}`}>
      {shown.map((x) => (
        <Avatar key={x.id} id={x.id} name={x.name} size={size}
          photo={x.photo} className={s.stacked} />
      ))}
      {rest > 0 && (
        <span className={`${s.avatar} ${s.stacked} ${s.rest}`}
          data-px={PX[size]}>
          <span aria-hidden="true" dir="ltr">+{rest}</span>
          {p.more !== undefined && (
            <span className="visually-hidden">{p.more(rest)}</span>
          )}
        </span>
      )}
    </span>
  );
}
