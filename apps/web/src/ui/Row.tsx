import type { HTMLAttributes, ReactNode } from "react";
import { RowLink, type RowLinkOptions } from "./RowLink";
import css from "./Row.module.css";

/**
 * The ledger row (concept D) on top of RowLink: one look and one
 * reveal for every list that wants it (People, Home, the long tail).
 *
 * The look, `rowClass` (or `<Row>`): at rest a hairline under the row,
 * inset from both edges; on hover (pointer screens only), on keyboard
 * focus inside the row, and when the row is the chosen one, the row
 * takes the --tone fill and its hairline widens to full bleed. The
 * hairline widens with a clip, never with layout, so nothing moves.
 *
 * The reveal, `<RowAct>`: the row's kind ("Leave request") sits at
 * the end; on the same triggers it crossfades to the action
 * ("Decide") with its key chip. On a touch screen there is no hover,
 * so the action is always shown, beside the kind.
 *
 * Reduced motion: the durations are 0.01 ms (theme/motion.css), so the
 * row arrives at its final look at once; no state lives in the motion.
 */

/** Class for any element that should look and reveal as a ledger row
 * (an `li`, a listbox option, a `<RowLink>`). */
export const rowClass = css.row ?? "";

/** Props of `<Row>`: RowLink's options plus the ledger extras. */
export interface RowProps extends RowLinkOptions {
  children: ReactNode;
  className?: string | undefined;
  /** Pass when the row holds its own buttons (see RowLink). */
  nested?: boolean | undefined;
  /** The chosen row: keeps the tone and the full hairline. */
  selected?: boolean | undefined;
}

/**
 * A whole-row link or button in the ledger look. Same press, keys and
 * semantics as `<RowLink>` (it is one); `selected` marks the chosen
 * row with `data-selected` (no ARIA of its own: say what is chosen in
 * the row's text or its list's semantics).
 */
export function Row(p: RowProps & Omit<HTMLAttributes<HTMLElement>,
  "onClick" | "role">): ReactNode {
  const { selected, className, ...rest } = p;
  const cls = [css.row, className].filter(Boolean).join(" ");
  return (
    <RowLink {...rest} className={cls} data-ledger=""
      data-selected={selected === true ? "" : undefined} />
  );
}

/**
 * The end of a row: its kind at rest, its action on reveal.
 *
 * - `kind`: what the row is ("Leave request", "Active"). Shown at
 *   rest; on touch it stays, beside the action.
 * - `action`: what pressing does ("Decide"), text or a link. Hidden
 *   (and out of reach) until the row reveals it, except on touch.
 * - `keyHint`: the key that does it ("D", "↵"), drawn as a chip on
 *   keyboard screens only; for sighted keyboard users, so it is
 *   hidden from screen readers (say the key in the page's own help).
 */
export function RowAct(p: { kind: ReactNode; action?: ReactNode;
  keyHint?: string | undefined; className?: string | undefined })
  : ReactNode {
  const cls = [css.act, p.className].filter(Boolean).join(" ");
  if (p.action === undefined) {
    return <span className={cls}><span className={css.kind}>{p.kind}</span>
    </span>;
  }
  return (
    <span className={cls} data-has-action="">
      <span className={css.kind}>{p.kind}</span>
      <span className={css.reveal}>
        {p.action}
        {p.keyHint !== undefined && <Kbd>{p.keyHint}</Kbd>}
      </span>
    </span>
  );
}

/** A key chip ("H", "↵"): for keyboard screens; hidden on touch. */
export function Kbd(p: { children: string }): ReactNode {
  return <kbd className={css.kbd} aria-hidden="true">{p.children}</kbd>;
}
