import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { ViewProps } from "../kernel/ui";
import { DownloadPdf } from "../pdf";
import p from "../pay/pay.module.css";
import { Card, SectionHeader, StatusChip, type KitTone } from "../ui/kit";
import { Outside } from "../shell/Outside";
import { Guide, PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { ownDoc } from "./access";
import { DocLines } from "./Lines";
import { stateOf, type DocState } from "./model";
import { settlementDocPdf } from "./pdf";
import { SignBox } from "./SignBox";
import { basisWord, routeWord } from "./words";

const TONE: Record<DocState, KitTone> = { none: "neutral",
  waiting: "attention", refused: "critical", signed: "positive" };

/**
 * `#/exitdoc`: the signed-in person's OWN settlement document, where
 * they read the lines and sign it with their typed name (owner answer
 * 24ck). The address carries no id, and the document is looked up from
 * the signed-in person (`ownDoc`), so no one can open another person's
 * by changing the link: any extra part of the path is "not found". The
 * IT manager and the chairman's board are turned away. HR's own tools
 * (record a paper copy, withdraw) are on the Pay pages, not here.
 */
export function MyDocView(q: ViewProps) {
  const { t: tr, lang } = useLocale();
  const { data, state } = useDemo();
  if (q.rest.length > 0) return <Outside missing />;
  if (state.readOnly || state.role === "it") return <Outside />;
  const doc = ownDoc(data, state);
  const name = doc === null ? "" : data.people.person(doc.employeeId)
    ?.name.en ?? "";
  const st = stateOf(doc);
  return (
    <div className={t.page}>
      <PageHead title={tr("exitdoc.myTitle")}
        lede={doc === null ? undefined : tr("exitdoc.myLede")}
        state={{ word: st === "signed" ? tr("exitdoc.docSigned")
          : st === "refused" ? tr("exitdoc.docRefused")
            : st === "waiting" ? tr("exitdoc.docWaiting")
              : tr("exitdoc.notIssued"),
        tone: st === "signed" ? "success" : st === "refused" ? "danger"
          : "neutral" }} />
      {doc === null && (
        <Guide title={tr("exitdoc.myGt")} why={tr("exitdoc.myGw")}
          steps={[tr("exitdoc.myS1"), tr("exitdoc.myS2"),
            tr("exitdoc.myS3")]} />)}
      {doc !== null && (
        <div className={p.stack}>
          <Card informational pad="md">
            <p><StatusChip tone={TONE[st]}>{st === "signed"
              ? tr("exitdoc.docSigned") : st === "refused"
                ? tr("exitdoc.docRefused") : tr("exitdoc.docWaiting")}
            </StatusChip></p>
            <p>{routeWord(tr, doc.route)}</p>
            <p className={p.note}>{basisWord(tr, doc.route)}</p>
          </Card>
          <Card as="section" labelledBy="exit-my-lines" pad="md">
            <SectionHeader level={2} id="exit-my-lines"
              title={tr("exitdoc.linesTitle")} />
            <DocLines lines={doc.lines} total={doc.total} />
            <p className={p.note}>{tr("exitdoc.myHonest")}</p>
          </Card>
          <Card container pad="md">
            <SignBox doc={doc} name={name} own />
          </Card>
          <div>
            <DownloadPdf label={tr("swMisc.exitDownloadPdf")} menu={false}
              doc={() => settlementDocPdf(data, doc, lang)} />
          </div>
        </div>)}
    </div>
  );
}
