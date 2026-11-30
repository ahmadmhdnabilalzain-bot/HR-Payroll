import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { PageFoot, PageHead } from "../ui/templates";
import { useW, type WordKey } from "./strings";
import s from "./pterms.module.css";

/** The frame of every page here, with the links between its pages. */
export function Page(p: { id: string; title: string; lede?: string | undefined;
  back?: { label: string; href: string } | undefined; links?: boolean;
  children: ReactNode }) {
  const { w } = useW();
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby={p.id}>
      <PageHead id={p.id} title={p.title} lede={p.lede}
        back={p.back} actions={p.links === true ? (
          <div className={s.row}>
            {([["navPolicy", ""], ["navPeople", "people"],
              ["navCategories", "categories"], ["navReport", "report"]] as
              [WordKey, string][]).map(([k, to]) => (
              <a key={k} className={`${b.btn} ${b.secondary}`}
                href={to === "" ? hrefOf("pterms") : hrefOf("pterms", to)}>
                {w(k)}</a>))}
          </div>) : undefined} />
      {p.children}
      <PageFoot />
    </section>
  );
}

/** The wall for a seat that may not read here. */
export function Outside() {
  const { w } = useW();
  return (
    <Page id="pt-out" title={w("title")}>
      <p className={s.note} role="status">{w("outside")}</p>
    </Page>
  );
}
