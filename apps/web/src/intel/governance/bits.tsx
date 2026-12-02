import type { ReactNode } from "react";
import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { PageHead, type HeaderState } from "../../ui/templates";
import s from "./gov.module.css";
import { Card, SectionHeader, StatTile } from "../../ui/kit";

export const govHref = (...rest: string[]): string =>
  hrefOf("intel", ...rest);

/** A page of the module: head, then children. */
export function GovPage(p: { id: string; title: string; lede: string;
  state?: HeaderState | undefined;
  back?: { label: string; href: string } | undefined;
  actions?: ReactNode; children: ReactNode }) {
  const { t } = useLocale();
  return (
    <section className={s.page} aria-labelledby={p.id}>
      <PageHead id={p.id} title={p.title} lede={p.lede}
        state={p.state} back={p.back ?? { label: t("swIntelGov.govHome"),
          href: hrefOf("home") }}
        actions={p.actions} />
      {p.children}
    </section>
  );
}

/**
 * A row of figures: a label under each number. Flat tiles only inform,
 * so none of them looks or acts like a control.
 */
export function Strip(p: { items: readonly (readonly [string,
  number | string])[] }) {
  return (
    <ul className={s.strip}>
      {p.items.map(([label, value]) => (
        <li key={label}>
          <StatTile flat label={label} value={value} />
        </li>
      ))}
    </ul>
  );
}

/**
 * A titled block. `informational` marks a block that only shows
 * information (nothing in it opens anything); `container` marks a block
 * that holds real controls in some states (the dead-click check then
 * tests its contents, not the block).
 */
export function Block(p: { id: string; title: string;
  children: ReactNode; informational?: boolean | undefined;
  container?: boolean | undefined }) {
  return (
    <Card as="section" labelledBy={p.id}
      informational={p.informational === true}
      container={p.container === true}>
      <SectionHeader level={2} id={p.id} title={p.title} />
      {p.children}
    </Card>
  );
}

/** The page for a module that is off, or a seat that may not open it. */
export function NotOpen(p: { off: boolean }) {
  const { t } = useLocale();
  return (
    <section className={s.page} aria-labelledby="gov-na">
      <PageHead id="gov-na"
        title={p.off ? t("swIntelGov.govNotOnTitle")
          : t("swIntelGov.govNotAvailTitle")}
        lede={p.off ? t("swIntelGov.govNotOnLede")
          : t("swIntelGov.govNotAvailLede")}
        back={{ label: t("swIntelGov.govHome"), href: hrefOf("home") }} />
      <p><a className={`${b.btn} ${b.secondary}`} href={hrefOf("home")}>
        {t("swIntelGov.govGoHome")}</a></p>
    </section>
  );
}

export function SceneNote() {
  const { t } = useLocale();
  return <p className={s.muted}>{t("swIntelGov.govSceneNote")}</p>;
}
