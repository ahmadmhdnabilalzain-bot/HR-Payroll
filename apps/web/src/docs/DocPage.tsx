import { hrefOf } from "../demo/route";
import { CHAIRMAN } from "../demo/sign-in";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { printPdf } from "../pdf/make";
import { withViewer } from "../pdf/DownloadPdf";
import { amountsHidden } from "../ui/mask";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { MoreMenu, PageHead, StatusPill } from "../ui/templates";
import { mayOriginal } from "./access";
import { Replace, Share } from "./Actions";
import { Details } from "./Details";
import { DocFinder } from "./DocFinder";
import { longDate } from "./facts";
import { pagesToPng, saveBlob } from "./images";
import { fieldPage, isDocKind } from "./kinds";
import type { DocTake } from "./docs-state";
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
  const { t } = useLocale();
  if (kind === "") return <DocFinder />;
  if (!isDocKind(kind) || subject === undefined) return <Gone
    title={t("swProMeDocs.docDocument")}
    why={t("swProMeDocs.docPageBadLink")} />;
  return <One key={`${kind}/${subject}`} kind={kind} subject={subject}
    focus={more[1] ?? null} />;
}

function Gone(p: { title: string; why: string }) {
  const { t } = useLocale();
  return (
    <section aria-labelledby="doc-h" className={s.wrap}>
      <PageHead id="doc-h" title={p.title} back={{
        label: t("swProMeDocs.docDocuments"), href: FINDER }} />
      <Card container pad="lg">
        <p className={s.muted}>{p.why}</p>
        <a className={`${b.btn} ${b.secondary}`} href={FINDER}>
          {t("swProMeDocs.docPageGo")}</a>
      </Card>
    </section>
  );
}

/** A document the person may not see: it exists; nothing more. */
function Denied(p: { title: string; viewer: Who }) {
  const { data } = useDemo();
  const { t } = useLocale();
  const hr = data.people.personas().hrId;
  return (
    <section aria-labelledby="doc-h" data-doc-denied=""
      className={s.wrap}>
      <PageHead id="doc-h" title={p.title} back={{
        label: t("swProMeDocs.docDocuments"), href: FINDER }} />
      <Card as="section" labelledBy="doc-denied" container pad="lg">
        <SectionHeader level={2} id="doc-denied"
          title={t("swProMeDocs.docPageDeniedTitle")} />
        <p className={s.muted}>{t("swProMeDocs.docPageDeniedOne")}</p>
        <p className={s.muted}>{t("swProMeDocs.docPageDeniedTwo")}</p>
        <div className={s.row}>
          {p.viewer.id !== hr && (
            <a className={`${b.btn} ${b.primary}`}
              href={hrefOf("messages", "to", hr)}>
              {t("swProMeDocs.docPageAskHr")}</a>)}
          <a className={`${b.btn} ${b.secondary}`} href={FINDER}>
            {t("swProMeDocs.docPageOpenable")}</a>
        </div>
      </Card>
    </section>
  );
}

function tone(d: DocRecord): "stop" | "warn" | "done" | null {
  if (d.daysLeft === null) return null;
  return d.daysLeft < 0 ? "stop" : d.daysLeft <= 30 ? "warn" : "done";
}

function One(p: { kind: DocKind; subject: string; focus: string | null }) {
  const o = useOpenDoc(p.kind, p.subject, p.focus);
  const { t } = useLocale();
  if (o.result === null) return <p role="status" className={s.muted}>
    {t("swProMeDocs.docPageOpening")}</p>;
  if (!o.result.ok) {
    return o.result.reason === "missing" ? <Gone
      title={t("swProMeDocs.docDocument")}
      why={t("swProMeDocs.docPageMissing")} />
      : <Denied title={o.result.title} viewer={o.viewer} />;
  }
  return <Open grant={o.result} viewer={o.viewer} shown={o.shown}
    focus={p.focus} copy={o.copy} />;
}

function Open(p: { grant: Extract<OpenResult, { ok: true }>;
  viewer: Who; shown: boolean; focus: string | null;
  copy: (c: string) => Promise<OpenResult> }) {
  const { data, state, dispatch } = useDemo();
  const { lang, t } = useLocale();
  const doc = p.grant.grant.doc;
  const me = p.viewer.readOnly ? CHAIRMAN.name[lang]
    : data.employee(p.viewer.id).name[lang];
  const on = data.expiry.asOf;
  const take = (how: DocTake): void => {
    dispatch({ type: "doc", op: { op: "take", docId: doc.id,
      by: p.viewer.id, how, on } });
    if (how === "print") {
      void printPdf(withViewer(recordPdf(doc, { numberText:
        numberFor(doc, p.shown), hideAmounts: amountsHidden(state),
      opener: me }), state), `${doc.id.replace("/", "-")}-record.pdf`);
      return;
    }
    // A draft is a copy marked across every page: it is never final.
    const get = how === "original" ? Promise.resolve(p.grant)
      : p.copy(how === "draft" ? `Draft, not issued, ${longDate(on)}`
        : `Copy for ${me}, ${longDate(on)}`);
    void get.then(async (r) => {
      if (!r.ok) return;
      const png = await pagesToPng(r.grant.pages);
      if (png !== null) await saveBlob(png, doc.fileName.replace(
        /\.png$/, how === "original" ? ".png"
          : how === "draft" ? "-draft.png" : "-copy.png"));
    });
  };
  const mark = doc.sensitive && !mayOriginal(p.viewer);
  // A letter not yet issued downloads only as a draft (never the
  // original), so it cannot pass as a final letter.
  const items = doc.draft ? [
    { label: t("swProMeDocs.docPageDownloadDraft"),
      onSelect: () => take("draft") },
    { label: t("swProMeDocs.docPagePrint"), onSelect: () => take("print") },
  ] : [
    ...(mark ? [] : [{ label: t("swProMeDocs.docPageDownloadOrig"),
      onSelect: () => take("original") }]),
    ...(doc.sensitive || mark ? [{ label: t("swProMeDocs.docPageDownloadMark"),
      onSelect: () => take("watermarked") }] : []),
    { label: t("swProMeDocs.docPagePrint"), onSelect: () => take("print") }];
  const tn = tone(doc);
  const page = p.focus === null ? 0 : fieldPage(doc.kind, p.focus);
  return (
    <section aria-labelledby="doc-h" className={s.wrap}>
      <PageHead id="doc-h" title={doc.title} lede={doc.holderName}
        back={{ label: t("swProMeDocs.docDocuments"),
          href: FINDER }}
        badge={tn === null ? undefined : <StatusPill tone={tn}>
          {tn === "stop" ? t("swProMeDocs.docExpired")
            : tn === "warn" ? t("swProMeDocs.docEndsSoon")
              : t("swProMeDocs.docValid")}</StatusPill>} />
      <div className={s.page}>
        {p.grant.grant.pages.length === 0 ? (
          <Card as="section" labelledBy="doc-file" container pad="lg">
            <SectionHeader level={2} id="doc-file"
              title={t("swProMeDocs.docPageFileTitle")} />
            <p className={s.muted}>{t("swProMeDocs.docPageFileNote")}</p>
            <a className={`${b.btn} ${b.primary}`} href={p.grant.grant.url}
              target="_blank" rel="noopener noreferrer">
              {t("swProMeDocs.docPageOpenFile")}</a>
          </Card>
        ) : (
          <Viewer pages={p.grant.grant.pages} title={doc.title}
            startPage={page} tools={<MoreMenu
              text={t("swProMeDocs.docPageDownload")}
              label={t("swProMeDocs.docPageDownloadAria")}
              items={items} />} />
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
