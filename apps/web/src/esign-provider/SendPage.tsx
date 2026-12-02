import type { RouteChoice } from "@payroll/engine";
import { useState } from "react";
import type { EsignDoc } from "../demo/data/esign-types";
import { hrefOf } from "../demo/route";
import { esignRows } from "../people/esign/model";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import { Card } from "../ui/kit";
import { canSee, OffPage, useEp } from "./Parts";
import { latestSend } from "./model";
import { planSend } from "./state";
import css from "./esignProvider.module.css";

/**
 * `#/esign-provider/send`: the documents waiting for signature, each
 * with its route. A send goes to the Demo signature provider, or stays
 * in the built-in way with the reason on record. With the switch off
 * the page shows only the switch and one line.
 */
export function SendPage() {
  const { t, state, data, enabled, add, log, line } = useEp();
  const toast = useToast();
  const [pick, setPick] = useState<Record<string, RouteChoice>>({});
  if (!canSee(state.role)) return <Outside />;
  if (!enabled) {
    return <OffPage title={t("esignProvider.sendTitle")}
      lede={t("esignProvider.sendLede")} />;
  }
  const waiting = esignRows(data, state).filter((r) =>
    r.progress.word === "Awaiting signature").map((r) => r.doc);
  const send = (doc: EsignDoc, choice: RouteChoice): void => {
    const step = { kind: "send" as const, docId: doc.id, title: doc.title,
      text: data.esign.text(doc), choice,
      signers: doc.signers.map((x) => ({ order: x.order, name: x.name,
        role: x.role })) };
    const p = planSend(enabled, state.nextEp, step);
    add(step);
    toast.show(p.envelope !== null
      ? t("esignProvider.sentToast", { id: p.envelope.envelopeId })
      : t("esignProvider.keptToast"));
  };
  return (
    <div className={css.page}>
      <PageHead title={t("esignProvider.sendTitle")}
        lede={t("esignProvider.sendLede")} />
      {waiting.length === 0 ? <Empty title={t("esignProvider.sendNone")} />
        : (
          <ul className={css.list}>
            {waiting.map((doc) => {
              const choice = pick[doc.id] ?? "provider";
              const last = latestSend(log, doc.id);
              return (
                <Card as="li" key={doc.id} pad="md" container>
                  <div className={css.grow}>
                    <strong>{doc.title}</strong>
                    <span className={css.muted}>{doc.subjectName}</span>
                    <span className={css.muted}>
                      {t("esignProvider.chainLabel")}</span>
                    <ol className={css.ordered}>
                      {doc.signers.map((x) => (
                        <li key={x.order}>{x.name}, {x.role}</li>))}
                    </ol>
                    {last !== null && <p className={css.note}>
                      {line(last)}</p>}
                  </div>
                  <div className={css.controls}>
                    <select aria-label={t("esignProvider.colRoute")}
                      value={choice} onChange={(e) => setPick({ ...pick,
                        [doc.id]: e.target.value as RouteChoice })}>
                      <option value="provider">
                        {t("esignProvider.routeProvider")}</option>
                      <option value="built-in">
                        {t("esignProvider.routeBuiltIn")}</option>
                    </select>
                    <button type="button"
                      className={`${b.btn} ${b.primary}`}
                      onClick={() => send(doc, choice)}>
                      {t("esignProvider.sendButton")}</button>
                    {last?.route === "built-in" && (
                      <a className={`${b.btn} ${b.secondary}`}
                        href={hrefOf("me", "sign")}>
                        {t("esignProvider.openBuiltIn")}</a>)}
                  </div>
                </Card>);
            })}
          </ul>)}
      <PageFoot />
    </div>
  );
}
