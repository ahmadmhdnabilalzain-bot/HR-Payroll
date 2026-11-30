import type { ReactNode } from "react";
import { PageHeader, type HeaderCrumb, type HeaderState }
  from "./templates";
import s from "./PageFrame.module.css";

/**
 * One page frame (UX review, design system): the shared gutter and
 * column, then the shared head (crumb, 28/600 title, optional state
 * word, actions). Every page that is not a template uses this so the
 * title sits at one height and one left edge.
 */
export function PageFrame(p: { crumbs?: HeaderCrumb[]; title: string;
  state?: HeaderState; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className={s["frame"]}>
      <PageHeader crumbs={p.crumbs ?? []} title={p.title}
        {...(p.state !== undefined ? { state: p.state } : {})}
        {...(p.actions !== undefined ? { actions: p.actions } : {})} />
      {p.children}
    </div>
  );
}
