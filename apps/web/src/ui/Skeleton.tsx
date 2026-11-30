import type { CSSProperties, ReactNode } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import s from "./Skeleton.module.css";

/** The seven type tokens a skeleton line can stand in for. */
type Type = 12 | 13 | 15 | 17 | 22 | 28 | 56;

const TYPE: Record<Type, string | undefined> = {
  12: s["t12"], 13: s["t13"], 15: s["t15"], 17: s["t17"], 22: s["t22"],
  28: s["t28"], 56: s["t56"],
};

/**
 * One bone: a line of text at a type token (`type`) and a width, or a
 * block of any `height`. Decorative: wrap a group in <SkeletonGroup>
 * so a screen reader hears one "Loading".
 */
export function Skeleton(p: { type?: Type; width?: string; height?: string;
  end?: boolean; className?: string }) {
  const style: CSSProperties = {};
  if (p.width !== undefined) style.inlineSize = p.width;
  if (p.height !== undefined) style.blockSize = p.height;
  const cls = [s["bone"], p.type === undefined ? undefined : s["line"],
    p.type === undefined ? undefined : TYPE[p.type], p.className]
    .filter((c): c is string => c !== undefined).join(" ");
  return <span className={cls} style={style} aria-hidden="true"
    {...(p.end === true ? { "data-end": "true" } : {})} />;
}

/** Announces "Loading" once and marks its bones as busy. */
export function SkeletonGroup(p: { children: ReactNode;
  label?: string; className?: string }) {
  const { t } = useLocale();
  return (
    <div role="status" aria-busy="true"
      {...(p.className === undefined ? {} : { className: p.className })}>
      <span className="visually-hidden">{p.label ?? t("kit.loading")}</span>
      {p.children}
    </div>
  );
}

/**
 * A table's skeleton: `rows` rows at the density's row height and one
 * bone per column, `widths` as CSS lengths (the last may be numeric:
 * pass `numeric` so its bone sits at the column's end).
 */
export function SkeletonTable(p: { rows?: number;
  widths: readonly string[]; numeric?: readonly number[];
  className?: string }) {
  const rows = p.rows ?? 6;
  const cols = p.widths.map(() => "1fr").join(" ");
  const style = { "--cols": cols } as CSSProperties;
  return (
    <SkeletonGroup {...(p.className === undefined ? {}
      : { className: p.className })}>
      <div className={s["table"]}>
        {Array.from({ length: rows }, (_, r) => (
          <div key={r} className={s["row"]} style={style}>
            {p.widths.map((w, c) => (
              <Skeleton key={c} width={w}
                end={p.numeric?.includes(c) === true} />
            ))}
          </div>
        ))}
      </div>
    </SkeletonGroup>
  );
}
