import type { ReactNode } from "react";
import s from "./panel.module.css";

/** A page's column. */
export function Page(p: { children: ReactNode }) {
  return <div className={s.page}>{p.children}</div>;
}
