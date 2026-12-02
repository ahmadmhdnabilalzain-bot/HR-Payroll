import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { Card, StatTile } from "../ui/kit";
import { PageHead } from "../ui/templates";
import { useEngage } from "./useEngage";
import s from "./engage.module.css";

/** A page of the module: its head, a way back, then the content. */
export function Page(p: { id: string; title: string; lede: string;
  back?: { label: string; href: string }; actions?: ReactNode;
  children: ReactNode }) {
  const { say } = useEngage();
  return (
    <section className={s.page} aria-labelledby={p.id}>
      <PageHead id={p.id} title={p.title} lede={p.lede}
        back={p.back ?? { label: say("home"), href: hrefOf("home") }}
        actions={p.actions} />
      {p.children}
    </section>
  );
}

/** A row of figures: a number and what it counts. */
export function Strip(p: { items: readonly [string, string | number][] }) {
  return (
    <ul className={s.strip}>
      {p.items.map(([label, value]) => (
        <li key={label}>
          <StatTile flat label={label} value={value} />
        </li>))}
    </ul>
  );
}

export function Pill(p: { strong?: boolean; children: ReactNode }) {
  return <span className={`${s.pill} ${p.strong === true ? s.pillStrong
    : ""}`}>{p.children}</span>;
}

/** What went wrong, said plainly, announced to a screen reader. */
export function Problems(p: { list: readonly string[] }) {
  if (p.list.length === 0) return null;
  return (
    <div role="alert">
      <Card variant="tinted" tone="critical" pad="sm" informational
        className={s.warn}>
        {p.list.map((t) => <p key={t}>{t}</p>)}
      </Card>
    </div>
  );
}

/** A bar for a share: the number is always written beside it. */
export function Bar(p: { label: string; value: number; of: number;
  text: string }) {
  const pct = p.of <= 0 ? 0 : Math.round((p.value / p.of) * 100);
  return (
    <div className={s.bar}>
      <span>{p.label}</span>
      <span className={s.track} aria-hidden="true">
        <span className={s.fill} style={{ inlineSize: `${String(pct)}%` }} />
      </span>
      <span className={s.barText}>{p.text}</span>
    </div>
  );
}

export function NotAvailable() {
  const { say } = useEngage();
  return (
    <Page id="eg-na" title={say("na.title")} lede={say("na.lede")}>
      <p><a className={`${b.btn} ${b.secondary}`} href={hrefOf("home")}>
        {say("home")}</a></p>
    </Page>
  );
}
