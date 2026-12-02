import type { ReactNode } from "react";
import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { useMaskText } from "../../ui/mask";
import { Card, SectionHeader } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import { canOpen, type IpPage } from "./access";
import { Figures } from "./Blocks";
import { useIp } from "./store";
import s from "./ip.module.css";

/** `#/intel-pay/<page>/<rest...>`. */
export const ipHref = (...rest: string[]): string =>
  hrefOf("intel-pay", ...rest);

/** Page names for the hub and the back links. */
export const PAGE_TITLE: Record<Exclude<IpPage, "finding">, MessageKey> = {
  liability: "swIntelPay.pageLiability", wps: "swIntelPay.pageWps",
  holdback: "swIntelPay.pageHoldback", recurring: "swIntelPay.pageRecurring",
  slider: "swIntelPay.pageSlider", lattice: "swIntelPay.pageLattice",
  dependants: "swIntelPay.pageDependants", travel: "swIntelPay.pageTravel",
  settings: "swIntelPay.pageSettings" };

/** A page that does not exist, or that this person may not open. */
export function NotAvailable() {
  const { t } = useLocale();
  return (
    <section className={s.page} aria-labelledby="ip-na">
      <PageHead id="ip-na" title={t("swIntelPay.naTitle")}
        lede={t("swIntelPay.naLede")}
        back={{ label: t("swIntelPay.naHome"), href: hrefOf("home") }} />
      <p><a className={`${b.btn} ${b.secondary}`} href={hrefOf("home")}>
        {t("swIntelPay.naGoHome")}</a></p>
    </section>
  );
}

/** Shows the children only to a role that may open the page. */
export function Guard(p: { page: IpPage; children: ReactNode }) {
  const { viewer } = useIp();
  return canOpen(viewer, p.page) ? <>{p.children}</> : <NotAvailable />;
}

/** A row of figures that only inform: flat StatTiles, label first. */
export function Strip(p: { items: readonly { label: string;
  value: ReactNode }[] }) {
  return (
    <Figures items={p.items.map((i) => ({ label: i.label,
      value: <span className="tabular">{i.value}</span> }))} />
  );
}

export function Chip(p: { children: ReactNode; title?: string }) {
  return <span className={s.chip}
    {...(p.title === undefined ? {} : { title: p.title })}>{p.children}</span>;
}

/** A line of information on a page. A kit Card: informational when it
 * holds no control; a container when it holds a link or a button. */
export function Note(p: { children: ReactNode; controls?: boolean;
  role?: "alert" | "status" }) {
  const ctl = p.controls === true;
  return (
    <Card variant="flat" pad="sm" informational={!ctl} container={ctl}>
      <div className={s.noteText} role={p.role}>{p.children}</div>
    </Card>
  );
}

/** A calendar day, formatted as the rest of the product does. */
export function Day(p: { iso: string }) {
  const { lang } = useLocale();
  return <>{formatDate(p.iso, lang)}</>;
}

export function useDay(): (iso: string) => string {
  const { lang } = useLocale();
  return (iso) => formatDate(iso, lang);
}

/** A titled card on the page (Visual v2): the title row, the lede, then
 * the body. It holds controls, so it is a container. */
export function Section(p: { id: string; title: string; lede?: string;
  children: ReactNode }) {
  return (
    <Card as="section" labelledBy={p.id} pad="md" container>
      <div className={s.stack}>
        <SectionHeader level={2} id={p.id} title={p.title} />
        {p.lede === undefined ? null : <p className={s.muted}>{p.lede}</p>}
        {p.children}
      </div>
    </Card>
  );
}

/** Buttons in the product's own vocabulary. */
export function Btn(p: { kind?: "primary" | "secondary"; label: string;
  onClick?: () => void; disabled?: boolean; href?: string;
  title?: string }) {
  const cls = `${b.btn} ${b[p.kind ?? "secondary"]}`;
  if (p.href !== undefined) {
    return <a className={cls} href={p.href}>{p.label}</a>;
  }
  return (
    <button type="button" className={cls} disabled={p.disabled === true}
      {...(p.onClick === undefined ? {} : { onClick: p.onClick })}
      {...(p.title === undefined ? {} : { title: p.title })}>{p.label}
    </button>
  );
}

/** The limit sentence every figure of a screen rests on: plain text. */
export function Basis(p: { children: ReactNode }) {
  const mask = useMaskText();
  return <p className={s.basis}>{typeof p.children === "string"
    ? mask(p.children) : p.children}</p>;
}
