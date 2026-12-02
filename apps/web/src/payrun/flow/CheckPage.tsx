import { useState } from "react";
import { isBlocking, openIssues } from "../../demo/derive";
import { hrefOf } from "../../demo/route";
import { formatMonth } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Card, SectionHeader, StatTile } from "../../ui/kit";
import { Money } from "../../ui/Money";
import { PageHead } from "../../ui/templates";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { whyNotSign } from "./chain";
import { ChainList } from "./ChainList";
import { CloseCard } from "./CloseCard";
import { runRows } from "./rows";
import { useRunFlow } from "./useRunFlow";
import f from "./flow.module.css";
import s from "../PayRun.module.css";

/**
 * `#/pay-run/check`: the Finance step of the run. The totals and the
 * chain, never one person's pay line (so the Finance officer seat may
 * open it). The Finance seat checks or sends the run back with a
 * reason; HR and the General Manager read where the run stands.
 */
export function CheckPage() {
  const api = useRunFlow();
  const { v, say, data, state, act } = api;
  const toast = useToast();
  const { t } = useLocale();
  const [reason, setReason] = useState("");
  const h = data.headline();
  const open = openIssues(data, state).filter((i) => !isBlocking(i)).length;
  const finance = v.seat === "finance";
  const why = v.chain !== "hr-finance-gm" ? "off"
    : v.signedOff ? "signed" : v.flow.file !== null ? "issued"
      : whyNotSign(v.chain, v.signs, 1, v.me, v.seat);
  const mine = v.check === null && why === null;
  const note = why === null ? null : why === "off" ? say("why.off")
    : why === "signed" ? say("why.signed") : why === "issued"
      ? say("why.issued") : why === "same-person" ? say("why.same")
        : why === "done" ? say("why.done") : why === "wrong-seat"
          ? say("why.seat") : say("why.notNext");
  return (
    <section aria-labelledby="check-title" className={s.step}>
      <PageHead id="check-title" title={say("check.title")}
        crumbs={[{ label: t("payrun.crumbRun"),
          href: hrefOf("pay-run", "review") }]}
        state={v.check === null ? { word: say("check.stWait"),
          tone: "warning" } : v.check.verdict === "checked"
          ? { word: say("check.stChecked"), tone: "success" }
          : { word: say("check.stBack"), tone: "warning" }}
        lede={say("check.sub", { month:
          formatMonth(h.runMonth, api.lang) })} />
      <div className={s.approveGrid}>
        <Card variant="flat" className={f.card}>
          <ChainList label={say("chain.label")} rows={runRows(api)} />
        </Card>
        <Card as="section" labelledBy="check-figures" container
          className={f.panel}>
          <SectionHeader id="check-figures"
            title={say("check.figures")} />
          <div className={f.figures}>
            <StatTile flat label={say("check.net", { n: h.headcount })}
              value={<Money value={h.netTotalFils} size="hero" />} />
            <StatTile flat label={say("check.file", { n: h.sifPeople })}
              value={<Money value={h.sifTotalFils} size="lg" />} />
          </div>
          <p className={f.foot}>{open === 0 ? say("check.allChecked")
            : say("check.openChecks", { n: open })}</p>
          {finance && mine && (
            <div className={s.approveActions}>
              <button type="button"
                className={`${b.btn} ${b.primary} ${b.large} ${s.act}`}
                onClick={() => {
                  act({ type: "rf-check", run: v.run, verdict: "checked",
                    maker: v.maker, seed: v.holder, by: v.me,
                    on: api.stamp(), reason: "" });
                  toast.show(say("toast.checked"));
                }}>{say("act.check")}</button>
              <label className={s.field}>{say("check.reason")}
                <input value={reason} maxLength={300}
                  onChange={(e) => setReason(e.target.value)} />
              </label>
              <button type="button"
                className={`${b.btn} ${b.quiet} ${b.large} ${s.act}`}
                disabled={reason.trim().length < 3} onClick={() => {
                  act({ type: "rf-check", run: v.run, verdict: "sent-back",
                    maker: v.maker, seed: v.holder, by: v.me,
                    on: api.stamp(), reason });
                  toast.show(say("toast.sentBack"));
                }}>{say("act.sendBack")}</button>
            </div>
          )}
          {note !== null && (
            <p className={s.why} data-tone="info" role="status">{note}</p>)}
          {!finance && v.seat !== null && (
            <a className={s.inlineLink} href={hrefOf("pay-run", "approve")}>
              {say("check.open")}</a>)}
        </Card>
      </div>
      <CloseCard />
    </section>
  );
}
