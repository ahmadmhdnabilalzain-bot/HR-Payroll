import {
  NC_CHANNEL_IDS,
  NC_KINDS,
  NC_SIGNOFF_KINDS,
  acceptsKind,
  type NcChannelId,
  type NcCode,
  type NcKind,
  type NcQuiet,
  type NcRoutes,
} from "@payroll/engine";
import { useState } from "react";
import { FeatureRow } from "../feature-switch/FeatureRow";
import { hrefOf } from "../demo/route";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import { Page } from "../ledger/bits";
import l from "../ledger/ledger.module.css";
import { onOn, type NcRouting, type NcStep } from "./model";
import { chKey, helpKey, kindKey, seatKey, whyKey } from "./keys";
import { holderOf, nextSeatOf, paramsFor, useNc } from "./useNc";
import x from "./notice.module.css";

const TIMES: readonly string[] = Array.from({ length: 48 }, (_, i) =>
  `${String(Math.floor(i / 2)).padStart(2, "0")}:` +
  `${i % 2 === 0 ? "00" : "30"}`);

/**
 * `#/notice-channels/setup`: the company's switch (the shared Setup
 * switch, OFF by default), the routing table and the company's quiet
 * hours; then two demo sends, a notice to someone who turned on the
 * connector it goes to, and a sign-off request to the person whose turn a
 * waiting leave advance is. Nothing is sent to anyone: every connector
 * here is a Demo connector.
 */
export function SetupPage() {
  const o = useNc();
  const { t, setting, log, state, data } = o;
  const toast = useToast();
  const [error, setError] = useState<NcCode | null>(null);
  const [routes, setRoutes] = useState<NcRoutes>(setting.routes);
  const [quiet, setQuiet] = useState<NcQuiet>(setting.quiet);
  const [kind, setKind] = useState<NcKind>("test-notice");
  const [to, setTo] = useState("");
  const [itemId, setItemId] = useState("");
  if (!o.work) return <Outside />;

  const saveSetting = (next: NcRouting): boolean => {
    const why = o.why({ kind: "setting", setting: next });
    setError(why);
    if (why !== null) return false;
    o.add({ kind: "setting", setting: next });
    return true;
  };
  const saveRouting = (): void => {
    if (saveSetting({ routes, quiet })) {
      toast.show(t("noticeChannels.saved"));
    }
  };

  const sendable = NC_KINDS.filter((k) => !NC_SIGNOFF_KINDS.includes(k));
  const via = o.routeOf(kind);
  const people = onOn(log, via);
  const who = people.find((c) => c.employee === to) ?? people[0];
  const sendNotice = (): void => {
    if (who === undefined) return;
    const step: NcStep = { kind: "send", employee: who.employee,
      channel: via, mkind: kind, ref: "", to: "",
      params: paramsFor(kind, o.who(who.employee)), held: null,
      subject: null, seat: null };
    const why = o.why(step);
    setError(why);
    if (why !== null) return;
    o.add(step);
    toast.show(t("noticeChannels.queued", { ref: `NTC-${String(
      state.noticeChannels.nextSeq).padStart(4, "0")}` }));
  };

  const waiting = state.leaveAdv.items.filter((it) =>
    o.waiting(it.id) !== undefined);
  const item = waiting.find((it) => it.id === itemId) ?? waiting[0];
  const seat = item === undefined ? null : nextSeatOf(item);
  const holder = seat === null ? null : holderOf(data, seat);
  const reqVia = o.routeOf("signoff-request");
  const holderOn = holder !== null &&
    o.consent(holder, reqVia).state === "on";
  const askSign = (mkind: "signoff-request" | "signoff-reminder"): void => {
    if (item === undefined || seat === null || holder === null) return;
    const step: NcStep = { kind: "send", employee: holder, channel: reqVia,
      mkind, ref: "", to: "", params: { name: o.who(holder), ref: item.id },
      held: null, subject: item.id, seat };
    const why = o.why(step);
    setError(why);
    if (why !== null) return;
    o.add(step);
    toast.show(t(mkind === "signoff-request" ? "noticeChannels.askSent"
      : "noticeChannels.reminderSent", { ref: item.id }));
  };

  return (
    <Page>
      <PageHead title={t("noticeChannels.title")}
        lede={t("noticeChannels.lede")} />
      <Card as="section" ariaLabel={t("noticeChannels.switchTitle")}
        container>
        <SectionHeader title={t("noticeChannels.switchTitle")} />
        <div className={x.body}>
          <ul className={l.list}>
            <FeatureRow feature="notice-channels" />
          </ul>
          <p className={l.note}>{t("noticeChannels.demoLine")}</p>
          <p className={l.note}>{t("noticeChannels.hrCannot")}</p>
          {error !== null && <p className={l.alert} role="alert">
            {t(whyKey(error))}</p>}
        </div>
      </Card>
      {!o.on ? (
        <Card informational>
          <p className={l.note}>{t("noticeChannels.off")}</p>
        </Card>
      ) : (
        <>
          <Card as="section" ariaLabel={t("noticeChannels.connectors")}
            informational>
            <SectionHeader title={t("noticeChannels.connectors")} />
            <ul className={`${l.list} ${x.body}`}>
              {NC_CHANNEL_IDS.map((c) => (
                <li key={c} className={`${l.item} ${x.line}`}>
                  <span className={l.itemMain}>
                    <span>{t(chKey(c))}</span>
                    <span className={l.note}>{t(helpKey(c))}</span>
                  </span>
                </li>))}
            </ul>
          </Card>
          <Card as="section" ariaLabel={t("noticeChannels.routing")}
            container>
            <SectionHeader title={t("noticeChannels.routing")} />
            <div className={x.body}>
              <p className={l.note}>{t("noticeChannels.routingHelp")}</p>
              <fieldset className={x.fieldset}>
                <legend className={l.note}>
                  {t("noticeChannels.routeTo")}</legend>
                {NC_KINDS.map((k) => (
                  <div key={k} className={l.field}>
                    <label htmlFor={`nc-r-${k}`}>{t(kindKey(k))}</label>
                    <select id={`nc-r-${k}`} className={l.select}
                      value={routes[k]} onChange={(e) => setRoutes({ ...routes,
                        [k]: e.target.value as NcChannelId })}>
                      {NC_CHANNEL_IDS.filter((c) => acceptsKind(c, k))
                        .map((c) => <option key={c} value={c}>
                          {t(chKey(c))}</option>)}
                    </select>
                  </div>))}
              </fieldset>
              <h3 className={x.h3}>{t("noticeChannels.quiet")}</h3>
              <p className={l.note}>{t("noticeChannels.quietHelp")}</p>
              <div className={x.row}>
                <div className={l.field}>
                  <label htmlFor="nc-q-from">
                    {t("noticeChannels.quietFrom")}</label>
                  <select id="nc-q-from" className={l.select}
                    value={quiet.from} onChange={(e) => setQuiet({ ...quiet,
                      from: e.target.value })}>
                    {TIMES.map((h) => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
                <div className={l.field}>
                  <label htmlFor="nc-q-to">{t("noticeChannels.quietTo")}</label>
                  <select id="nc-q-to" className={l.select} value={quiet.to}
                    onChange={(e) => setQuiet({ ...quiet,
                      to: e.target.value })}>
                    {TIMES.map((h) => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
              </div>
              <div className={l.acts}>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={saveRouting}>{t("noticeChannels.save")}</button>
              </div>
            </div>
          </Card>
          <Card as="section" ariaLabel={t("noticeChannels.send")} container>
            <SectionHeader title={t("noticeChannels.send")} />
            <div className={x.body}>
              <p className={l.note}>{t("noticeChannels.sendHelp")}</p>
              {people.length === 0 ? <Empty compact
                title={t("noticeChannels.nobody")} /> : (
                <>
                  <div className={x.row}>
                    <div className={l.field}>
                      <label htmlFor="nc-kind">
                        {t("noticeChannels.kind")}</label>
                      <select id="nc-kind" className={l.select} value={kind}
                        onChange={(e) => setKind(e.target.value as NcKind)}>
                        {sendable.map((k) => <option key={k} value={k}>
                          {t(kindKey(k))}</option>)}
                      </select>
                    </div>
                    <div className={l.field}>
                      <label htmlFor="nc-to">{t("noticeChannels.to")}</label>
                      <select id="nc-to" className={l.select}
                        value={who?.employee ?? ""}
                        onChange={(e) => setTo(e.target.value)}>
                        {people.map((c) => <option key={c.employee}
                          value={c.employee}>{o.who(c.employee)}</option>)}
                      </select>
                    </div>
                  </div>
                  <p className={l.note}>{t("noticeChannels.viaChannel",
                    { channel: t(chKey(via)) })}</p>
                  <div className={l.acts}>
                    <button type="button" className={`${b.btn} ${b.primary}`}
                      onClick={sendNotice}>{t("noticeChannels.queue")}</button>
                  </div>
                </>)}
            </div>
          </Card>
          <Card as="section" ariaLabel={t("noticeChannels.askSign")}
            container>
            <SectionHeader title={t("noticeChannels.askSign")} />
            <div className={x.body}>
              <p className={l.note}>{t("noticeChannels.askSignHelp")}</p>
              {item === undefined ? <Empty compact
                title={t("noticeChannels.noWaiting")} /> : (
                <>
                  <div className={l.field}>
                    <label htmlFor="nc-item">
                      {t("noticeChannels.request")}</label>
                    <select id="nc-item" className={l.select} value={item.id}
                      onChange={(e) => setItemId(e.target.value)}>
                      {waiting.map((it) => <option key={it.id} value={it.id}>
                        {it.id}</option>)}
                    </select>
                  </div>
                  <p className={l.note} data-testid="nc-next">
                    {t("noticeChannels.nextSigner", { name: holder === null
                      ? "-" : o.who(holder), seat: seat === null ? "-"
                      : t(seatKey(seat)) })}</p>
                  {!holderOn && <p className={l.note}>
                    {t("noticeChannels.notOn", { channel: t(chKey(reqVia)) })}
                  </p>}
                  <div className={l.acts}>
                    <button type="button" className={`${b.btn} ${b.primary}`}
                      disabled={!holderOn}
                      onClick={() => askSign("signoff-request")}>
                      {t("noticeChannels.askSend")}</button>
                    <button type="button" className={`${b.btn} ${b.secondary}`}
                      disabled={!holderOn}
                      onClick={() => askSign("signoff-reminder")}>
                      {t("noticeChannels.reminderSend")}</button>
                  </div>
                </>)}
            </div>
          </Card>
          <Card as="section" ariaLabel={t("noticeChannels.openLog")} container>
            <div className={l.acts}>
              <a className={`${b.btn} ${b.secondary}`}
                href={hrefOf("notice-channels", "log")}>
                {t("noticeChannels.openLog")}</a>
            </div>
          </Card>
        </>)}
      <PageFoot />
    </Page>
  );
}
