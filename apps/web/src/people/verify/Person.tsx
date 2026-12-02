import type { ReactNode } from "react";
import { Avatar } from "../../ui/kit";
import v from "./verify.module.css";

/**
 * A person's face beside a row's words: the first line, and a quiet
 * second line when there is one. The avatar is decorative: the name
 * is written beside it.
 */
export function PersonLine(p: { id: string; name: string; main: ReactNode;
  sub?: ReactNode }) {
  return (
    <span className={v.person}>
      <Avatar id={p.id} name={p.name} size={32} />
      <span className={v.stack}>
        <span>{p.main}</span>
        {p.sub !== undefined && <small>{p.sub}</small>}
      </span>
    </span>
  );
}
