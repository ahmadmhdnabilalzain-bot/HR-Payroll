import { useState, type ReactNode } from "react";
import b from "../../ui/button.module.css";
import { Drawer } from "../../ui/Drawer";
import s from "../desk.module.css";

/**
 * "Why this figure": a button that opens a drawer with the inputs, the
 * rule, the arithmetic line by line and the basis, as plain lines a
 * reader can add up.
 */
export function Why(p: { label: string; title: string; lede: string;
  lines: readonly string[]; basis: string; extra?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={`${b.btn} ${b.quiet}`}
        aria-label={`${p.label}: ${p.title}`}
        onClick={() => setOpen(true)}>{p.label}</button>
      <Drawer open={open} onClose={() => setOpen(false)} title={p.title}
        lede={p.lede}>
        <ol className={s.meta} aria-label={p.title}>
          {p.lines.map((x, i) => <li key={`${String(i)}-${x}`}>{x}</li>)}
        </ol>
        {p.extra}
        <p className={s.basis}>{p.basis}</p>
      </Drawer>
    </>
  );
}
