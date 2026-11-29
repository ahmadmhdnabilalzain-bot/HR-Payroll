import { hrefOf } from "../demo/route";
import { CHAIRMAN } from "../demo/sign-in";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { printPdf } from "../pdf/make";
import { withViewer } from "../pdf/DownloadPdf";
import { amountsHidden } from "../ui/mask";
import b from "../ui/button.module.css";
import { MoreMenu, PageHead, StatusPill } from "../ui/templates";
import { mayOriginal } from "./access";
import { Replace, Share } from "./Actions";
import { Details } from "./Details";
import { DocFinder } from "./DocFinder";
import { longDate } from "./facts";
import { pagesToPng, saveBlob } from "./images";
import { fieldPage, isDocKind } from "./kinds";
import { numberFor } from "./port";
import { recordPdf } from "./record-pdf";
import { useOpenDoc } from "./useDoc";
import type { DocKind, DocRecord, OpenResult, Viewer as Who }
  from "./types";
import { Viewer } from "./Viewer";
import s from "./docs.module.css";

const FINDER = hrefOf("doc");

/** `#/doc` is the finder; `#/doc/<kind>/<subject>[/<field>]` one file. */
export function DocPage({ rest }: { rest: string[] }) {
  const [kind = "", ...more] = rest;
  const subject = more[0];
  if (kind === "") return <DocFinder />;
  if (!isDocKind(kind) || subject === undefined) return <Gone
    title="Document" why="This link does not name a document." />;
  return <One key={`${kind}/${subject}`} kind={kind} subject={subject}
    focus={more[1] ?? null} />;
}

function Gone(p: { title: string; why: string }) {
  return (
    <section aria-labelledby="doc-h" className={s.wrap}>
      <PageHead id="doc-h" title={p.title} back={{ label: "Documents",
        href: FINDER }} />
      <div className={s.denied}>
        <p>{p.why}</p>
        <a className={`${b.btn} ${b.secondary}`} href={FINDER}>
          Go to documents</a>
      </div>
    </section>
  );
}

/** A document the person may not see: it exists; nothing more. */
function Denied(p: { title: string; viewer: Who }) {
  const { data } = useDemo();
  const hr = data.people.personas().hrId;
  return (
    <section aria-labelledby="doc-h" data-doc-denied=""
      className={s.wrap}>
      <PageHead id="doc-h" title={p.title} back={{ label: "Documents",
        href: FINDER }} />
      <div className={s.denied}>
        <h2>Not shown to you</h2>
        <p>This document exists. It is not shown to you.</p>
        <p>Your role does not open it. If you need it, ask HR.</p>
        <div className={s.row}>
          {p.viewer.id !== hr && (
            <a className={`${b.btn} ${b.primary}`}
              href={hrefOf("messages", "to", hr)}>Ask HR</a>)}
          <a className={`${b.btn} ${b.secondary}`} href={FINDER}>
            Documents you can open</a>
        </div>
      </div>
    </section>
  );
}

function tone(d: DocRecord): "stop" | "warn" | "done" | null {
  if (d.daysLeft === null) return null;
  return d.daysLeft < 0 ? "stop" : d.daysLeft <= 30 ? "warn" : "done";
}

function One(p: { kind: DocKind; subject: string; focus: string | null }) {
  const o = useOpenDoc(p.kind, p.subject, p.focus);
  if (o.result === null) return <p role="status" className={s.muted}>
    Opening the document.</p>;
  if (!o.result.ok) {
    return o.result.reason === "missing" ? <Gone title="Document"
      why="It may have been removed, or the link is old." />
      : <Denied title={o.result.title} viewer={o.viewer} />;
  }
  return <Open grant={o.result} viewer={o.viewer} shown={o.shown}
    focus={p.focus} copy={o.copy} />;
}

function Open(p: { grant: Extract<OpenResult, { ok: true }>;
  viewer: Who; shown: boolean; focus: string | null;
  copy: (c: string) => Promise<OpenResult> }) {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const doc = p.grant.grant.doc;
  const me = p.viewer.readOnly ? CHAIRMAN.name[lang]
    : data.employee(p.viewer.id).name[lang];
  const on = data.expiry.asOf;
  const take = (how: "original" | "watermarked" | "print"): void => {
    dispatch({ type: "doc", op: { op: "take", docId: doc.id,
      by: p.viewer.id, how, on } });
    if (how === "print") {
      void printPdf(withViewer(recordPdf(doc, { numberText:
        numberFor(doc, p.shown), hideAmounts: amountsHidden(state),
      opener: me }), state), `${doc.id.replace("/", "-")}-record.pdf`);
      return;
    }
    const get = how === "original" ? Promise.resolve(p.grant)
      : p.copy(`Copy for ${me}, ${longDate(on)}`);
    void get.then(async (r) => {
      if (!r.ok) return;
      const png = await pagesToPng(r.grant.pages);
      if (png !== null) await saveBlob(png, doc.fileName.replace(
        /\.png$/, how === "original" ? ".png" : "-copy.png"));
    });
  };
  const mark = doc.sensitive && !mayOriginal(p.viewer);
  const items = [
    ...(mark ? [] : [{ label: "Download the original",
      onSelect: () => take("original") }]),
    ...(doc.sensitive || mark ? [{ label: "Download a watermarked copy",
      onSelect: () => take("watermarked") }] : []),
    { label: "Print as PDF", onSelect: () => take("print") }];
  const t = tone(doc);
  const page = p.focus === null ? 0 : fieldPage(doc.kind, p.focus);
  return (
    <section aria-labelledby="doc-h" className={s.wrap}>
      <PageHead id="doc-h" title={doc.title} lede={doc.holderName}
        back={{ label: "Documents", href: FINDER }}
        badge={t === null ? undefined : <StatusPill tone={t}>
          {t === "stop" ? "Expired" : t === "warn" ? "Ends soon"
            : "Valid"}</StatusPill>} />
      <div className={s.page}>
        {p.grant.grant.pages.length === 0 ? (
          <div className={s.denied}>
            <h2>The file</h2>
            <p>It opens from a signed address that lapses in a minute.</p>
            <a className={`${b.btn} ${b.primary}`} href={p.grant.grant.url}
              target="_blank" rel="noopener noreferrer">
              Open the file</a>
          </div>
        ) : (
          <Viewer pages={p.grant.grant.pages} title={doc.title}
            startPage={page} tools={<MoreMenu text="Download"
              label="Download or print" items={items} />} />
        )}
        <div className={s.panel} id="doc-panel">
          <Details doc={doc} viewer={p.viewer} shown={p.shown} />
          <Replace doc={doc} viewer={p.viewer} />
          <Share doc={doc} viewer={p.viewer} />
        </div>
      </div>
    </section>
  );
}
