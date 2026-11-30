import type { ReactNode } from "react";
import { useLocale } from "../i18n/LocaleProvider";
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
  const { t } = useLocale();
  // The UI conformance rules: a way back (Home) and one state word.
  const crumbs = p.crumbs ?? [{ label: t("home.crumbHome"), href: "#/" }];
  return (
    <div className={s["frame"]}>
      <PageHeader crumbs={crumbs} title={p.title}
        state={p.state ?? { word: t("tpl.stateOpen") }}
        {...(p.actions !== undefined ? { actions: p.actions } : {})} />
      {p.children}
    </div>
  );
}
