import type { ReactNode } from "react";
import { hrefOf } from "../../demo/route";
import b from "../../ui/button.module.css";
import { PageHead, type HeaderState } from "../../ui/templates";
import s from "./gov.module.css";

export const govHref = (...rest: string[]): string =>
  hrefOf("intel", ...rest);

/** A page of the module: head, then children. */
export function GovPage(p: { id: string; title: string; lede: string;
  state?: HeaderState | undefined;
  back?: { label: string; href: string } | undefined;
  actions?: ReactNode; children: ReactNode }) {
  return (
    <section className={s.page} aria-labelledby={p.id}>
      <PageHead id={p.id} title={p.title} lede={p.lede}
        state={p.state} back={p.back ?? { label: "Home", href: hrefOf("home") }}
        actions={p.actions} />
      {p.children}
    </section>
  );
}

/** A row of figures: a label under each number. */
export function Strip(p: { items: readonly (readonly [string,
  number | string])[] }) {
  return (
    <ul className={s.strip}>
      {p.items.map(([label, value]) => (
        <li key={label} className={s.stat}>
          <span className={s.statN}>{value}</span>
          <span className={s.statL}>{label}</span>
        </li>
      ))}
    </ul>
  );
}

export function Block(p: { id: string; title: string;
  children: ReactNode }) {
  return (
    <section className={s.section} aria-labelledby={p.id}>
      <h2 id={p.id} className={s.h2}>{p.title}</h2>
      {p.children}
    </section>
  );
}

/** The page for a module that is off, or a seat that may not open it. */
export function NotOpen(p: { off: boolean }) {
  return (
    <section className={s.page} aria-labelledby="gov-na">
      <PageHead id="gov-na"
        title={p.off ? "Not switched on" : "Not available"}
        lede={p.off ? "This is not switched on for your company."
          : "It may have been removed, or it is not yours to open."}
        back={{ label: "Home", href: hrefOf("home") }} />
      <p><a className={`${b.btn} ${b.secondary}`} href={hrefOf("home")}>
        Go to Home</a></p>
    </section>
  );
}

export const DEMO_SCENE = "Demo scene: sample data. Nothing here is " +
  "filed or sent; entries stay in this browser tab only.";

export function SceneNote() {
  return <p className={s.muted}>{DEMO_SCENE}</p>;
}
