import type { ReactNode } from "react";
import { maskNode, useMaskText } from "../ui/mask";
import s from "./accountant.module.css";

/** Label and value rows, masked while Hide amounts is on. */
export function Facts(p: { items: { label: string; value: ReactNode }[] }) {
  const mask = useMaskText();
  return (
    <dl className={s.facts}>
      {p.items.map((x) => (
        <div key={x.label}>
          <dt>{x.label}</dt>
          <dd>{maskNode(mask, x.value)}</dd>
        </div>
      ))}
    </dl>
  );
}
