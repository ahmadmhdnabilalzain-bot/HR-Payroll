import {
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { useLocale } from "../i18n/LocaleProvider";
import b from "./button.module.css";

export type ButtonVariant = "primary" | "secondary" | "quiet" | "danger" |
  "icon";
export type ButtonSize = "l" | "m" | "s";

const VARIANT: Record<ButtonVariant, string | undefined> = {
  primary: b["primary"], secondary: b["secondary"], quiet: b["quiet"],
  danger: b["danger"], icon: b["icon"],
};
const SIZE: Record<ButtonSize, string | undefined> = {
  l: b["large"], m: undefined, s: b["small"],
};

/** The classes of a button, for a link or a label that must look like
 * one (`<a className={buttonClass("primary")}>`). */
export function buttonClass(variant: ButtonVariant = "secondary",
  size: ButtonSize = "m", extra?: string): string {
  return [b["btn"], VARIANT[variant], SIZE[size], extra]
    .filter((c): c is string => c !== undefined && c !== "").join(" ");
}

type Native = Omit<ButtonHTMLAttributes<HTMLButtonElement>,
  "className" | "children">;

export interface ButtonProps extends Native {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Working: the working word shows in the same box, a thin line runs
   * under it, and the click does nothing until it ends. */
  loading?: boolean;
  /** The working word, "Signing off…"; "Working…" when left out. */
  working?: string;
  /** A keyboard hint chip ("S", "Enter") after the label. */
  hint?: string;
  className?: string;
  /** The label; for variant "icon" the icon (name it with aria-label). */
  children: ReactNode;
}

/**
 * The one button. Sizes L 52, M 44, S 32 (a phone never under 44);
 * states rest, hover, pressed, focus, loading and disabled come from
 * button.module.css. A loading button stays focusable and keeps its
 * width (both words share one cell), so nothing around it moves.
 */
export function Button(p: ButtonProps) {
  const { t } = useLocale();
  const { variant = "secondary", size = "m", loading = false, working,
    hint, className, children, onClick, type, ...rest } = p;
  const word = working ?? `${t("kit.working")}…`;
  const guard = (e: MouseEvent<HTMLButtonElement>): void => {
    if (loading) {
      e.preventDefault();
      return;
    }
    onClick?.(e);
  };
  const classes = buttonClass(variant, size, className);
  if (variant === "icon") {
    return (
      <button type={type ?? "button"} className={classes} onClick={guard}
        aria-busy={loading || undefined}
        aria-disabled={loading || rest.disabled || undefined} {...rest}>
        {children}
      </button>
    );
  }
  return (
    <button type={type ?? "button"} className={classes} onClick={guard}
      aria-busy={loading || undefined}
      aria-disabled={loading || rest.disabled || undefined} {...rest}>
      <span className={b["words"]}>
        <span className={b["label"]}>
          {children}
          {hint !== undefined && (
            <kbd className={b["hint"]} aria-hidden="true">{hint}</kbd>
          )}
        </span>
        <span className={b["working"]} aria-hidden={!loading}>{word}</span>
      </span>
    </button>
  );
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  /** Plain-text name when `label` is an icon. */
  name?: string;
}

/**
 * A segmented control: one choice of a few, a radio group that looks
 * like a row of buttons. Arrow keys move the choice, Home and End go
 * to the ends; the chosen one is ink.
 */
export function Segmented<T extends string>(p: {
  label: string;
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange(v: T): void;
  className?: string;
}) {
  const id = useId();
  const group = useRef<HTMLDivElement>(null);
  const index = Math.max(0, p.options.findIndex((o) => o.value === p.value));
  const go = (i: number): void => {
    const n = p.options.length;
    const next = p.options[(i + n) % n];
    if (next === undefined) return;
    p.onChange(next.value);
    group.current?.querySelectorAll<HTMLElement>("[role=radio]")
      [(i + n) % n]?.focus();
  };
  const key = (e: KeyboardEvent): void => {
    const rtl = document.documentElement.dir === "rtl";
    const fwd = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    if (e.key === fwd || e.key === "ArrowDown") go(index + 1);
    else if (e.key === back || e.key === "ArrowUp") go(index - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(p.options.length - 1);
    else return;
    e.preventDefault();
  };
  return (
    <div ref={group} role="radiogroup" aria-label={p.label}
      className={`${b["seg"]} ${p.className ?? ""}`.trim()}
      onKeyDown={key}>
      {p.options.map((o, i) => (
        <button key={o.value} id={`${id}-${o.value}`} type="button"
          role="radio" aria-checked={o.value === p.value}
          {...(o.name === undefined ? {} : { "aria-label": o.name })}
          tabIndex={i === index ? 0 : -1} className={b["segItem"]}
          onClick={() => p.onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/**
 * An action and its menu as one object: the main button, then a
 * chevron button. The menu itself belongs to the caller (`onMenu`).
 */
export function SplitButton(p: {
  variant?: "primary" | "secondary";
  children: ReactNode;
  onClick(): void;
  onMenu(e: MouseEvent<HTMLButtonElement>): void;
  menuLabel: string;
  menu: ReactNode;
  loading?: boolean;
  working?: string;
}) {
  const v = p.variant ?? "primary";
  return (
    <span className={b["split"]}>
      <Button variant={v} onClick={p.onClick}
        {...(p.loading === undefined ? {} : { loading: p.loading })}
        {...(p.working === undefined ? {} : { working: p.working })}>
        {p.children}
      </Button>
      <button type="button" className={buttonClass(v)}
        aria-label={p.menuLabel} aria-haspopup="menu"
        onClick={p.onMenu}>
        {p.menu}
      </button>
    </span>
  );
}
