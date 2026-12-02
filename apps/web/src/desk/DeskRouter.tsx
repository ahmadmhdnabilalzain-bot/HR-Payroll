import { useLocale } from "../i18n/LocaleProvider";
import { Suspense } from "react";
import { hrefOf } from "../demo/route";
import { Card } from "../ui/kit";
import { RowChevron, RowLink } from "../ui/RowLink";
import { Loading } from "../ui/templates";
import type { ViewProps } from "../views";
import { useDeskLite } from "./ctx";
import { deskOn, offWords } from "./flags";
import { deskPages, pageByPath } from "./pages";
import { NotAvailable, NotOn, Page } from "./ui";
import s from "./desk.module.css";

/**
 * `#/desk/<idea>[/...]`: the daily-work desk. The shell lets any role
 * reach an unlisted `#/desk/...` path, so this router checks the
 * module switch and the role itself. A module that is off answers
 * "not on for your company"; a seat that may not open it answers
 * "not available", the same as a page that does not exist.
 */
export function DeskRouter(p: ViewProps) {
  const { t } = useLocale();
  return (
    <Suspense fallback={<Loading label={t("swDesk.routerLoading")} />}>
      <Routed rest={p.rest} />
    </Suspense>
  );
}

function Routed(p: { rest: string[] }) {
  const c = useDeskLite();
  const [path, ...more] = p.rest;
  if (path === undefined) return <Front />;
  const page = pageByPath(path);
  if (page === undefined) return <NotAvailable />;
  if (!page.mayOpen(c.viewer)) return <NotAvailable />;
  if (!deskOn(page.id)) {
    return <NotOn title={page.title} why={offWords(page.id)} />;
  }
  return <page.View rest={more} />;
}

/** `#/desk`: what is on for this tenant and open to this seat. */
function Front() {
  const c = useDeskLite();
  const { t } = useLocale();
  const mine = deskPages().filter((x) => deskOn(x.id) &&
    x.mayOpen(c.viewer));
  return (
    <Page id="desk-front" title={t("swDesk.frontTitle")}
      lede={t("swDesk.frontLede")}>
      {mine.length === 0 ? (
        <p className={s.muted}>{t("swDesk.frontNone")}</p>
      ) : (
        <ul className={s.list} aria-label={t("swDesk.frontTitle")}>
          {mine.map((x) => (
            <Card as="li" key={x.id} container pad="none">
              <RowLink href={hrefOf("desk", x.path)} className={s.card}>
                <span className={s.cardTitle}>{x.title}</span>
                <RowChevron />
              </RowLink>
            </Card>))}
        </ul>)}
    </Page>
  );
}
