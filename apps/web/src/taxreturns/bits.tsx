import type { Fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { Explainable, type Explanation } from "../components/explain";
import { hrefOf } from "../demo/route";
import { DownloadPdf, type PdfDoc } from "../pdf";
import { Money } from "../ui/Money";
import { Status, type Tone } from "../ui/Status";
import { PageHead } from "../ui/templates";
import s from "../otherpay/otherpay.module.css";
import type { RetKind } from "./model";
import type { Tax } from "./useTax";
import type { Say } from "./words";

/** A page of the tax returns: the two tabs, then the content. */
export function Page(p: { say: Say; on: RetKind; title: string;
  /** The one state word in the head (the return's stage). */
  state?: string; children: ReactNode }) {
  return (
    <div className={s.wrap}>
      <PageHead title={p.title}
        state={p.state === undefined ? undefined : { word: p.state }} />
      <nav aria-label={p.say("tabs.label")}>
        <ul className={s.tabs}>
          {(["vat", "ct"] as const).map((k) => (
            <li key={k}>
              <a href={hrefOf("taxreturns", k)}
                aria-current={p.on === k ? "page" : undefined}>
                {p.say(`tabs.${k}`)}</a>
            </li>))}
        </ul>
      </nav>
      {p.children}
    </div>
  );
}

/** A figure that opens its working: always through <Money/>, so Hide
 * amounts masks it, and the IT manager never reaches the page. */
export function Fig(p: { value: Fils | null; ex: Explanation;
  none?: string; size?: "sm" | "md" | "lg" }) {
  return (
    <Explainable explanation={p.ex}>
      {p.value === null ? <span>{p.none ?? "—"}</span>
        : <Money value={p.value} size={p.size ?? "sm"} tween={false} />}
    </Explainable>
  );
}

const DONE = new Set(["signed-off", "computed", "entered", "total",
  "complete", "full", "none"]);
const CHECK = new Set(["not-entered", "blocked", "waiting", "undecided",
  "prepared", "reviewed", "incomplete"]);

/** A status: a dot and the plain word, never a filled pill. */
export function Pill(p: { state: string; children: ReactNode }) {
  const tone: Tone = DONE.has(p.state) ? "done"
    : CHECK.has(p.state) ? "check" : "neutral";
  return <Status tone={tone}>{p.children}</Status>;
}

/** The return as a PDF on the letterhead, in the page's language. The
 * tap writes an audit line (tax-pdf). */
export function TaxPdf(p: { t: Tax; ret: RetKind; doc: () => PdfDoc;
  name: string }) {
  const { t } = p;
  return (
    <DownloadPdf doc={p.doc} filename={`${p.name}-${t.lang}.pdf`}
      label={t.say("pdf.button")} menu={false}
      onRun={() => t.act({ type: "tax-pdf", ret: p.ret, lang: t.lang })} />
  );
}
