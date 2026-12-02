import { fils } from "@payroll/engine";
import { useState } from "react";
import { Explainable } from "../../components/explain";
import { hrefOf } from "../../demo/route";
import { Card, SectionHeader, StatTile } from "../../ui/kit";
import { Money } from "../../ui/Money";
import { PageHead } from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import { useLocale } from "../../i18n/LocaleProvider";
import { DeclineControl } from "../../ui/decline/DeclineControl";
import { DeclineReason } from "../../ui/decline/DeclineReason";
import b from "../../ui/button.module.css";
import { nextStep } from "../flow/chain";
import { ChainList, type ChainRow } from "../flow/ChainList";
import { financeHolder } from "../flow/view";
import { Account } from "./Account";
import { effectExplain } from "./explain";
import { NoRecall } from "./NoRecall";
import {
  isLast,
  seatsOf,
  totalsOf,
  whyNotDecline,
  whyNotSign,
  whyNotVoid,
  type Correction,
  type Why,
} from "./model";
import { useCorr, type CorrApi } from "./useCorr";
import f from "../flow/flow.module.css";
import c2 from "./Corr.module.css";
import s from "../PayRun.module.css";

const TONE = { draft: "warning", "signed-off": "success", declined:
  "warning", void: "warning" } as const;

function rows(api: CorrApi, c: Correction): ChainRow[] {
  const { say, who, role, day, v, data } = api;
  const seats = seatsOf(c);
  const now = nextStep(c.signs);
  return seats.map((seat, i): ChainRow => {
    const sign = c.signs[i] ?? null;
    const last = isLast(c, i);
    const waiting = seat === "finance" ? say("row.waitFinance")
      : say("row.waitFinal");
    const open = c.status === "draft" ? i === now : false;
    const by = sign !== null ? sign.by : seat === "finance"
      ? financeHolder(data) : seat === "gm" ? v.checker : "";
    const label = sign === null ? waiting : i === 0 ? say("row.prepared")
      : seat === "finance" ? say("row.checked") : say("row.signed");
    return { key: `${seat}-${i}`, label, who: by === "" ? "" : who(by),
      role: by === "" ? "" : role(by),
      when: sign === null ? say("row.notYet") : day(sign.on),
      state: sign !== null ? "done" : open ? "now"
        : c.status === "draft" ? "later" : "bad",
      extra: last ? (
        <p className={s.chainWhen}>
          {sign?.code === true ? say("row.code") : say("mfa.title")}</p>
      ) : undefined };
  });
}

function Effects(p: { c: Correction }) {
  const api = useCorr();
  const { say, who } = api;
  const line = (k: string): string => say(`kind.${k as "other"}`);
  if (p.c.status !== "signed-off") {
    return <p className={s.stepSub}>{say("fx.none")}</p>;
  }
  return (
    <div>
      {p.c.effects.map((e) => (
        <div key={`${e.kind}-${e.employee}`} className={c2.effect}
          data-testid={`effect-${e.kind}`}>
          <div className={c2.effectHead}>
            <span>{who(e.employee)}: {say(`fx.${e.kind}`)}</span>
            <Explainable explanation={effectExplain(p.c, e,
              who(e.employee), say, line)}>
              <Money value={fils(BigInt(e.fils))} size="md" />
            </Explainable>
          </div>
          <p className={c2.effectText}>
            {e.kind === "rectification" ? say("fx.rectificationText")
              : e.kind === "deduction"
                ? say("fx.deductionText", { ref: e.ref ?? "" })
                : say("fx.salaryFileText")}</p>
          {e.kind === "rectification" && (
            <a className={s.inlineLink} href={hrefOf("otherpay")}>
              {say("fx.open")}</a>)}
        </div>))}
    </div>
  );
}

/** `#/pay-run/run-corrections/<id>`: one correction and its chain. */
export function CorrPage(p: { id: string }) {
  const api = useCorr();
  const { say, who, v, signedOff, fileOut, find } = api;
  const toast = useToast();
  const { t: tp } = useLocale();
  const [code, setCode] = useState("");
  const [refused, setRefused] = useState<Why | null>(null);
  const c = find(p.id);
  if (c === undefined) {
    return (
      <section className={s.step}>
        <h1 className={s.stepTitle}>{say("na.title")}</h1>
        <a className={s.inlineLink}
          href={hrefOf("pay-run", "run-corrections")}>{say("back")}</a>
      </section>
    );
  }
  const step = nextStep(c.signs);
  const asked = step !== null && isLast(c, step);
  const given = /^\d{6}$/.test(code.trim());
  const ctx = { person: v.me, seat: v.seat, signedOff, fileOut,
    code: given };
  const signWhy = whyNotSign(c, ctx);
  const t = totalsOf(c.lines);
  const sign = (): void => {
    const action = { type: "pc-sign" as const, id: c.id, by: v.me,
      on: api.stamp(), code: given, signedOff, fileOut };
    if (signWhy !== null && signWhy !== "CORRECTION_FILE_ISSUED") {
      setRefused(signWhy);
      return;
    }
    api.act(action);
    setRefused(signWhy);
    if (signWhy === null) {
      setCode("");
      toast.show(asked ? say("toast.signedOff") : say("toast.signed"));
    }
  };
  const voidIt = (): void => {
    api.act({ type: "pc-void", id: c.id, by: v.me, on: api.stamp() });
    toast.show(say("toast.voided"));
  };
  const declineWith = (reason: string): void => {
    api.act({ type: "pc-decline", id: c.id, by: v.me, on: api.stamp(),
      reason });
    toast.show(say("toast.declined"));
  };
  const nextWho = step === null ? "" : seatsOf(c)[step] === "finance"
    ? who(financeHolder(api.data)) : seatsOf(c)[step] === "gm"
      ? who(v.checker) : who(v.maker);
  const hint = c.status !== "draft" ? say("why.closed")
    : signWhy === "SOD_VIOLATION" ? say("why.next")
      : signWhy === "FORBIDDEN" ? say("why.seat") : null;
  return (
    <section aria-labelledby="corr-page-title" className={s.step}>
      <PageHead id="corr-page-title" title={say("page.title")}
        crumbs={[{ label: say("title"),
          href: hrefOf("pay-run", "run-corrections") }]}
        state={{ word: say(`st.${c.status}`), tone: TONE[c.status] }}
        lede={step === null ? "" : say("next", { who: nextWho })} />
      <NoRecall />
      <div className={s.approveGrid}>
        <Card variant="flat" className={f.card}>
          <ChainList label={say("page.chain")} rows={rows(api, c)} />
        </Card>
        <Card variant="flat" as="section" labelledBy="corr-reason"
          className={f.card}>
          <SectionHeader id="corr-reason" title={say("page.reason")} />
          <p>{c.reason}</p>
          <DeclineReason reason={c.declineReason} />
          <div className={f.figures}>
            <StatTile label={say("total.to")}
              value={<Money value={fils(BigInt(t.toPeople))} size="lg" />} />
            <StatTile label={say("total.back")}
              value={<Money value={fils(BigInt(t.back))} size="lg" />} />
          </div>
          {c.status === "draft" && asked && (
            <div className={c2.codeRow}>
              <p className={s.blockSub}>{say("mfa.body")}</p>
              <label className={s.field}>{say("mfa.field")}
                <input inputMode="numeric" autoComplete="one-time-code"
                  maxLength={6} value={code}
                  onChange={(e) => setCode(e.target.value)} />
              </label>
            </div>)}
          {c.status === "draft" && (
            <div className={s.approveActions}>
              {step !== null && (
                <button type="button"
                  className={`${b.btn} ${b.primary} ${b.large}`}
                  onClick={sign}>{asked ? say("act.signOff")
                    : say("act.sign")}</button>)}
              {whyNotDecline(c, { seat: v.seat }) === null && (
                <DeclineControl label={say("act.decline")}
                  className={`${b.btn} ${b.secondary} ${b.large}`}
                  title={tp("paydecline.correctionTitle")}
                  submitLabel={tp("paydecline.submit")}
                  onDecline={declineWith} />)}
              {whyNotVoid(c, { person: v.me, seat: v.seat }) === null && (
                <button type="button"
                  className={`${b.btn} ${b.quiet} ${b.large}`}
                  onClick={voidIt}>
                  {say("act.void")}</button>)}
            </div>)}
          {hint !== null && (
            <p className={s.why} role="status" data-tone="info">{hint}</p>)}
          {refused !== null && (
            <p className={s.why} role="alert" data-testid="corr-refused">
              <strong>{say("refused")}</strong>{" "}
              {refused === "MFA_REQUIRED" ? say("why.code")
                : api.refusal(refused)}</p>)}
        </Card>
      </div>
      {v.seat !== "finance" && (
        <>
      <Card variant="flat" as="section" labelledBy="corr-lines"
        className={f.card}>
      <SectionHeader id="corr-lines" title={say("page.lines")} />
      <div className={f.tableWrap}>
      <table className={s.table}>
        <tbody>
          {c.lines.map((l) => (
            <tr key={l.id}>
              <th scope="row">{who(l.employee)}</th>
              <td>{say(`kind.${l.kind}`)}</td>
              <td>{say(`dir.${l.dir}`)}{l.onFile
                ? `, ${say("fx.salary-file")}` : ""}</td>
              <td className={s.numCol}>
                <Money value={fils(BigInt(l.fils))} size="sm" /></td>
            </tr>))}
        </tbody>
      </table>
      </div>
      </Card>
      <Card variant="flat" as="section" labelledBy="corr-fx" className={f.card}>
      <SectionHeader id="corr-fx" title={say("fx.title")} />
      <Effects c={c} />
      </Card>
        </>
      )}
      <Account />
      <Card variant="flat" as="section" labelledBy="corr-audit"
        className={f.card}>
        <SectionHeader id="corr-audit" title={say("audit.title")}
          sub={say("audit.body")} />
        <a className={s.inlineLink} href={hrefOf("reports", "audit")}>
          {say("audit.open")}</a>
      </Card>
    </section>
  );
}
