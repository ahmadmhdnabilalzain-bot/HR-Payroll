import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { StatusChip } from "../ui/kit";
import { Drawer } from "../ui/Drawer";
import { Outside } from "../shell/Outside";
import { useHc } from "./use";
import s from "./hirecost.module.css";

/** "Explain" opens a drawer with the plain lines behind a figure. */
export function Explain(p: { open: boolean; onClose(): void;
  title: string; lines: readonly string[]; children?: ReactNode }) {
  const { say } = useHc();
  return (
    <Drawer open={p.open} onClose={p.onClose} title={p.title}
      lede={say("exOwn")}>
      <ul className={s.explain}>
        {p.lines.map((l) => <li key={l}>{l}</li>)}
      </ul>
      {p.children}
    </Drawer>
  );
}

export function ExplainButton(p: { label: string; onOpen(): void }) {
  const { say } = useHc();
  return (
    <button type="button" className={`${b.btn} ${b.quiet}`}
      aria-label={`${say("explain")}: ${p.label}`} onClick={p.onOpen}>
      {say("explain")}</button>
  );
}

/** The four pages of the module, as links under the title. */
export function SubNav(p: { here: "cost" | "report" | "emirati" |
  "retention" }) {
  const { say } = useHc();
  const items = [["cost", say("navCost"), hrefOf("hirecost")],
    ["report", say("navReport"), hrefOf("hirecost", "report")],
    ["emirati", say("navEmirati"), hrefOf("hirecost", "emirati")],
    ["retention", say("navRetention"),
      hrefOf("hirecost", "retention")]] as const;
  return (
    <nav className={s.sub} aria-label={say("costTitle")}>
      {items.map(([id, label, href]) => (
        <a key={id} href={href} className={s.subLink}
          {...(id === p.here ? { "aria-current": "page" as const } : {})}>
          {label}</a>))}
    </nav>
  );
}

/** HR and the General manager open these pages; others see Outside. */
export function Guard(p: { children: ReactNode }) {
  const { staff } = useHc();
  return staff ? <>{p.children}</> : <Outside />;
}

export const pct = (bps: number): string =>
  `${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 1)}%`;

/** A marked word beside a row or a figure (the sample set). */
export const Tag = (p: { children: ReactNode }) =>
  <StatusChip tone="info">{p.children}</StatusChip>;

/** A status the pack gives no answer to: the word, with its mark. */
export const NotComputed = (p: { children: ReactNode }) =>
  <StatusChip tone="neutral" quiet>{p.children}</StatusChip>;
