import {
  recipientLabel,
  type NcChannelId,
  type NcCode,
} from "@payroll/engine";
import { useState } from "react";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Drawer } from "../ui/Drawer";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit/tone";
import { useToast } from "../ui/Toast";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import { Page } from "../ledger/bits";
import l from "../ledger/ledger.module.css";
import { chKey, consentKey, kindKey, stateKey, whyKey } from "./keys";
import { consents, deliveries, dueOf, type NcDelivery, type NcEvent,
  type NcStep } from "./model";
import { stampNow } from "../signoff/helpers";
import { useNc } from "./useNc";
import x from "./notice.module.css";

const TONE: Record<NcDelivery["state"], KitTone> = {
  queued: "info", held: "attention", delivered: "positive",
  failed: "critical",
};

/**
 * `#/notice-channels/log`: every notice with its connector, kind and
 * where it stands (held notices say until when), each reply and whether
 * the chain took it, the sign-off requests still waiting for a reply,
 * and who turned on what. It holds no payslip, no amount and no full
 * phone number: a recipient is shown by its last four digits.
 */
export function LogPage() {
  const o = useNc();
  const { t, log, data } = o;
  const toast = useToast();
  const [error, setError] = useState<NcCode | null>(null);
  const [open, setOpen] = useState<NcDelivery | null>(null);
  if (!o.work) return <Outside />;
  if (!o.on) return (
    <Page>
      <PageHead title={t("noticeChannels.logTitle")}
        lede={t("noticeChannels.off")} />
    </Page>);

  const rows = deliveries(log).reverse();
  const count = (s: NcDelivery["state"]): number =>
    rows.filter((r) => r.state === s).length;
  const waiting = rows.some((r) => r.state === "queued" ||
    r.state === "held");
  const read = (): void => {
    const step: NcStep = { kind: "settle", results: [] };
    const why = o.why(step);
    setError(why);
    if (why !== null) return;
    const n = dueOf(log, stampNow(data)).length;
    o.add(step);
    toast.show(t("noticeChannels.readDone", { n }));
  };
  const replies = log.filter((e): e is Extract<NcEvent, { kind: "reply" }> =>
    e.kind === "reply").reverse();
  const seen: { employee: string; channel: NcChannelId }[] = [];
  const pending = [] as { employee: string; channel: NcChannelId;
    subject: string; ref: string }[];
  for (const e of [...log].reverse()) {
    if (e.kind !== "send" || (e.mkind !== "signoff-request" &&
      e.mkind !== "signoff-reminder")) continue;
    if (seen.some((k) => k.employee === e.employee && k.channel ===
      e.channel)) continue;
    seen.push({ employee: e.employee, channel: e.channel });
    if (e.subject !== null && o.waiting(e.subject) !== undefined) {
      pending.push({ employee: e.employee, channel: e.channel,
        subject: e.subject, ref: e.ref });
    }
  }
  const answer = (employee: string, channel: NcChannelId, text: string)
    : void => {
    const why = o.reply(employee, channel, text);
    setError(why);
    if (why === null) toast.show(t("noticeChannels.replyTaken"));
  };
  const stamp = (iso: string): string => `${o.day(iso)} ${o.time(iso)}`;
  const st = (d: NcDelivery): string => t(stateKey(d.state));

  return (
    <Page>
      <PageHead title={t("noticeChannels.logTitle")}
        lede={t("noticeChannels.logLede")} />
      <Card as="section" ariaLabel={t("noticeChannels.logTitle")} container>
        <div className={x.body}>
          <p className={l.note}>{t("noticeChannels.demoLine")}</p>
          <p className={l.note} data-testid="nc-summary">
            {t("noticeChannels.summary",
            { q: count("queued"), h: count("held"), d: count("delivered"),
              f: count("failed") })}</p>
          <p className={l.note}>{t("noticeChannels.whyFigures")}</p>
          <div className={l.acts}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={!waiting} onClick={read}>
              {t("noticeChannels.read")}</button>
          </div>
          {error !== null && <p className={l.alert} role="alert">
            {t(whyKey(error))}</p>}
          {rows.length === 0 ? <Empty compact
            title={t("noticeChannels.none")} /> : (
            <div className={x.scroll} role="region" tabIndex={0}
              aria-label={t("noticeChannels.logTitle")}>
              <table className={l.table} data-testid="nc-log">
                <thead><tr>
                  {(["when", "who", "channel", "kind", "ref", "to", "state",
                    "reason"] as const).map((k) => <th key={k} scope="col">
                    {t(`noticeChannels.col.${k}` as "noticeChannels.col.when")}
                    </th>)}
                </tr></thead>
                <tbody>{rows.map((d) => (
                  <tr key={d.ev.ref}>
                    <td>{stamp(d.at)}</td>
                    <td>{o.who(d.ev.employee)}</td>
                    <td>{t(chKey(d.ev.channel))}</td>
                    <td>{t(kindKey(d.ev.mkind))}</td>
                    <td className={l.mono}>{d.ev.ref}</td>
                    <td className={l.mono}>{recipientLabel(d.ev.channel,
                      d.ev.to)}</td>
                    <td data-testid="nc-state">
                      <StatusChip tone={TONE[d.state]}>
                        {d.state === "held" && d.until !== null
                          ? t("noticeChannels.heldUntil", { when: `${o.day(
                            d.until)} ${d.until.slice(11, 16)}` })
                          : st(d)}
                      </StatusChip>
                    </td>
                    <td>
                      {d.reason === "demo-unreachable"
                        ? t("noticeChannels.rUnreachable") : ""}
                      <button type="button"
                        className={`${b.btn} ${b.secondary}`}
                        onClick={() => setOpen(d)}>
                        {t("noticeChannels.why")}</button>
                    </td>
                  </tr>))}
                </tbody>
              </table>
            </div>)}
        </div>
      </Card>
      <Card as="section" ariaLabel={t("noticeChannels.openTitle")} container>
        <SectionHeader title={t("noticeChannels.openTitle")} />
        <div className={x.body}>
          <p className={l.note}>{t("noticeChannels.openHelp")}</p>
          {pending.length === 0 ? <Empty compact
            title={t("noticeChannels.noOpen")} /> : (
            <ul className={l.list}>
              {pending.map((r) => (
                <li key={`${r.employee}-${r.channel}`}
                  className={`${l.item} ${x.line}`}>
                  <span className={l.itemMain}>
                    <span>{t("noticeChannels.openLine", { ref: r.subject,
                      name: o.who(r.employee) })}</span>
                    <span className={l.note}>{t(chKey(r.channel))}</span>
                  </span>
                  <span className={l.acts}>
                    <button type="button" className={`${b.btn} ${b.primary}`}
                      onClick={() => answer(r.employee, r.channel, "1")}>
                      {t("noticeChannels.reply1")}</button>
                    <button type="button"
                      className={`${b.btn} ${b.secondary}`}
                      onClick={() => answer(r.employee, r.channel, "2")}>
                      {t("noticeChannels.reply2")}</button>
                  </span>
                </li>))}
            </ul>)}
        </div>
      </Card>
      <Card as="section" ariaLabel={t("noticeChannels.repliesTitle")}
        informational>
        <SectionHeader title={t("noticeChannels.repliesTitle")} />
        <div className={x.body}>
          <p className={l.note}>{t("noticeChannels.repliesHelp")}</p>
          {replies.length === 0 ? <Empty compact
            title={t("noticeChannels.noReplies")} /> : (
            <ul className={l.list}>
              {replies.map((r) => (
                <li key={r.seq} className={`${l.item} ${x.line}`}>
                  <span className={l.itemMain}>
                    <span>{o.who(r.employee)}, {t(chKey(r.channel))}</span>
                    <span className={l.note}>{stamp(r.on)} {r.text} -
                      {r.code === null ? t("noticeChannels.taken")
                        : t(whyKey(r.code))}</span>
                  </span>
                </li>))}
            </ul>)}
        </div>
      </Card>
      <Card as="section" ariaLabel={t("noticeChannels.consents")}
        informational>
        <SectionHeader title={t("noticeChannels.consents")} />
        <div className={x.body}>
          <p className={l.note}>{t("noticeChannels.consentsHelp")}</p>
          {consents(log).length === 0 ? <Empty compact
            title={t("noticeChannels.noConsents")} /> : (
            <ul className={l.list}>
              {consents(log).map((c) => (
                <li key={`${c.employee}-${c.channel}`}
                  className={`${l.item} ${x.line}`}>
                  <span className={l.itemMain}>
                    <span>{o.who(c.employee)}, {t(chKey(c.channel))}</span>
                    <span className={l.note}>
                      {t(consentKey(c.state))}, {o.day(c.since)}
                    </span>
                  </span>
                </li>))}
            </ul>)}
        </div>
      </Card>
      <Drawer open={open !== null} onClose={() => setOpen(null)}
        title={open === null ? "" : open.ev.ref}
        lede={t("noticeChannels.demoLine")}>
        {open !== null && (
          <div className={x.wrap}>
            <p>{open.state === "held" ? t("noticeChannels.whyHeld")
              : open.state === "queued" ? t("noticeChannels.whyQueued")
                : open.state === "delivered" ? t("noticeChannels.whyDelivered")
                  : t("noticeChannels.whyFailed")}</p>
            <p className={l.note}>{open.ev.mkind === "payslip-ready"
              ? t("noticeChannels.whyLink") : ""}</p>
          </div>)}
      </Drawer>
      <PageFoot />
    </Page>
  );
}
