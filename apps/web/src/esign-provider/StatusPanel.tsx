import { demoProvider } from "@payroll/engine";
import { esignRows } from "../people/esign/model";
import { hrefOf } from "../demo/route";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { PageFoot, PageHead } from "../ui/templates";
import { canSee, OffPage, statusHref, useEp } from "./Parts";
import {
  changedOf,
  latestSend,
  readsOf,
  sendsOf,
  signedOf,
  stateOf,
} from "./model";
import { planSend } from "./state";
import css from "./esignProvider.module.css";

/**
 * `#/esign-provider/status/<document>`: one document's provider status.
 * Each check moves the demo one step; a signed envelope shows its signed
 * file and certificate record. Every send stays in the history, and an
 * older envelope is shown as superseded by a newer send.
 */
export function StatusPanel({ docId }: { docId: string }) {
  const { t, state, data, enabled, add, log, when, word, line } = useEp();
  const toast = useToast();
  if (!canSee(state.role)) return <Outside />;
  if (!enabled) {
    return <OffPage title={t("esignProvider.statusTitle")}
      lede={t("esignProvider.statusLede")} />;
  }
  const last = latestSend(log, docId);
  const doc = esignRows(data, state).find((r) => r.doc.id === docId)?.doc
    ?? null;
  const back = { label: t("esignProvider.statusTitle"),
    href: statusHref() };
  if (last === null) {
    return (
      <div className={css.page}>
        <PageHead title={t("esignProvider.statusTitle")} back={back} />
        <p className={css.note}>{t("esignProvider.notFound")}</p>
        <PageFoot />
      </div>);
  }
  const env = last.envelope;
  const envId = env?.envelopeId ?? null;
  const signed = envId === null ? null : signedOf(log, envId);
  const checks = envId === null ? 0 : readsOf(log, envId);
  const changed = envId === null ? null : changedOf(log, envId);
  const history = sendsOf(log, docId).slice().reverse();

  const check = (): void => {
    if (env === null) return;
    const next = demoProvider().status(env, checks + 1).state;
    add({ kind: "read", envelopeId: env.envelopeId });
    toast.show(t("esignProvider.statusToast", { state: word(next) }));
  };
  const sendAgain = (): void => {
    if (doc === null) return;
    const step = { kind: "send" as const, docId, title: doc.title,
      text: data.esign.text(doc), choice: "provider" as const,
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
      <PageHead title={last.title} back={back} />
      <Card as="section" container pad="md"
        ariaLabel={t("esignProvider.panelState")}>
        <dl className={css.dl}>
          <dt>{t("esignProvider.panelProvider")}</dt>
          <dd>{env === null ? t("esignProvider.routeBuiltIn")
            : `${t("esignProvider.providerName")}, ` +
              t("esignProvider.connectorName")}</dd>
          <dt>{t("esignProvider.panelEnvelope")}</dt>
          <dd>{envId ?? "-"}</dd>
          <dt>{t("esignProvider.panelRoute")}</dt>
          <dd>{last.route === "provider" ? t("esignProvider.routeProvider")
            : t("esignProvider.routeBuiltIn")}</dd>
          <dt>{t("esignProvider.panelState")}</dt>
          <dd>{envId === null ? t("esignProvider.stateBuiltIn")
            : word(stateOf(log, envId))}</dd>
          <dt>{t("esignProvider.colChanged")}</dt>
          <dd>{changed === null ? "-" : when(changed.on, changed.time)}</dd>
          <dt>{t("esignProvider.panelChecks", { n: checks })}</dt>
          <dd>
            <details className={css.figure}>
              <summary>{t("esignProvider.outWhy")}</summary>
              <p className={css.note}>{t("esignProvider.checksWhy")}</p>
            </details>
          </dd>
        </dl>
        {envId !== null && <p className={css.note}>
          {t("esignProvider.checkNote")}</p>}
        {last.route === "built-in" && <p className={css.note}>
          {line(last)}</p>}
        <div className={css.controls}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={envId === null || signed !== null} onClick={check}>
            {t("esignProvider.checkStatus")}</button>
          {doc !== null && signed === null && (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={sendAgain}>{t("esignProvider.sendAgain")}</button>)}
          {last.route === "built-in" && (
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("me", "sign")}>
              {t("esignProvider.openBuiltIn")}</a>)}
        </div>
      </Card>
      {signed !== null && (
        <>
          <Card as="section" informational pad="md"
            ariaLabel={t("esignProvider.signedFile")}>
            <SectionHeader level={2} title={t("esignProvider.signedFile")} />
            <p className={css.note}>{t("esignProvider.signedFileNote")}</p>
            <p className={css.muted}>{signed.file.fileName}</p>
            <pre className={css.pre}>{signed.file.text}</pre>
          </Card>
          <Card as="section" informational pad="md"
            ariaLabel={t("esignProvider.certTitle")}>
            <SectionHeader level={2} title={t("esignProvider.certTitle")} />
            <p className={css.note}>{t("esignProvider.certNote")}</p>
            <dl className={css.dl}>
              <dt>{t("esignProvider.colDocument")}</dt>
              <dd>{signed.certificate.title}</dd>
              <dt>{t("esignProvider.panelProvider")}</dt>
              <dd>{signed.certificate.providerLabel}, {
                signed.certificate.connector}</dd>
              <dt>{t("esignProvider.panelEnvelope")}</dt>
              <dd>{signed.certificate.envelopeId}</dd>
              <dt>{t("esignProvider.certFingerprint")}</dt>
              <dd>{signed.certificate.fingerprint}</dd>
              <dt>{t("esignProvider.colChanged")}</dt>
              <dd>{when(signed.certificate.recordedOn,
                signed.certificate.recordedTime)}</dd>
            </dl>
            <p className={css.note}>{t("esignProvider.certRecorded", {
              date: data.esign.date(signed.certificate.recordedOn).display,
              time: signed.certificate.recordedTime })}</p>
            <SectionHeader level={3} title={t("esignProvider.certSigners")} />
            <ol className={css.ordered}>
              {signed.certificate.signers.map((x) => (
                <li key={x.order}>{x.name}, {x.role}: {t(
                  "esignProvider.signedAt", {
                    date: data.esign.date(x.signedOn).display,
                    time: x.signedTime })}</li>))}
            </ol>
          </Card>
        </>)}
      <Card as="section" informational pad="md"
        ariaLabel={t("esignProvider.historyTitle")}>
        <SectionHeader level={2} title={t("esignProvider.historyTitle")} />
        <p className={css.note}>{t("esignProvider.historyNote")}</p>
        <ul className={css.list}>
          {history.map((e, i) => (
            <li key={e.seq} className={css.item}>
              <div className={css.grow}>
                <strong>{e.envelope?.envelopeId
                  ?? t("esignProvider.routeBuiltIn")}</strong>
                <span className={css.muted}>{when(e.on, e.time)}</span>
                <span className={css.note}>{line(e)}</span>
              </div>
              <span className={css.muted}>{i === 0
                ? t("esignProvider.current")
                : t("esignProvider.superseded")}</span>
            </li>))}
        </ul>
      </Card>
      <PageFoot />
    </div>
  );
}
