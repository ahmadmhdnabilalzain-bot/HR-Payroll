import {
  NC_CHANNELS,
  NC_CHANNEL_IDS,
  NC_CONSENT_VERSION,
  type NcChannelId,
  type NcCode,
  type NcQuiet,
} from "@payroll/engine";
import { useState } from "react";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit/tone";
import { useToast } from "../ui/Toast";
import { PageFoot, PageHead } from "../ui/templates";
import { Page } from "../ledger/bits";
import l from "../ledger/ledger.module.css";
import { windowOf, type NcStep } from "./model";
import { chKey, helpKey, whyKey } from "./keys";
import { useNc, type Nc } from "./useNc";
import x from "./notice.module.css";

/** A person's connector: its state, and the steps they may take on it. */
function Connector(p: { id: NcChannelId; o: Nc }) {
  const { id, o } = p;
  const { t } = o;
  const toast = useToast();
  const [addr, setAddr] = useState("");
  const [agree, setAgree] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<NcCode | null>(null);
  const c = o.mine(id);
  const chat = NC_CHANNELS[id].kind === "chat";
  const run = (step: NcStep): boolean => {
    const why = o.why(step);
    setError(why);
    if (why !== null) return false;
    o.add(step);
    return true;
  };
  const turnOn = (): void => {
    if (run({ kind: "optin", employee: o.me, channel: id, address: addr })) {
      setTyped("");
    }
  };
  const confirm = (): void => {
    if (run({ kind: "confirm", employee: o.me, channel: id,
      version: NC_CONSENT_VERSION, typed })) {
      toast.show(t("noticeChannels.done", { connector: t(chKey(id)) }));
    }
  };
  const turnOff = (): void => {
    if (run({ kind: "optout", employee: o.me, channel: id })) {
      toast.show(t("noticeChannels.offDone", { connector: t(chKey(id)) }));
    }
  };
  const label = c.state === "on" ? t("noticeChannels.mOn", { when: o.day(
    c.since) }) : c.state === "pending" ? t("noticeChannels.mPending")
    : c.state === "off" ? t("noticeChannels.mOff") : t("noticeChannels.mNone");
  const tone: KitTone = c.state === "on" ? "positive"
    : c.state === "pending" ? "attention" : "neutral";
  return (
    <Card as="section" ariaLabel={t(chKey(id))} container>
      <SectionHeader title={t(chKey(id))} />
      <div className={x.body}>
        <p className={l.note}>{t(helpKey(id))}</p>
        <p role="status" className={x.state} data-testid="nc-mine">
          <StatusChip tone={tone}>{label}</StatusChip>
        </p>
        {(c.state === "none" || c.state === "off") && (
          <>
            <div className={l.field}>
              <label htmlFor={`nc-addr-${id}`}>
                {t(chat ? "noticeChannels.mAddrChat"
                  : "noticeChannels.mAddrPhone")}
              </label>
              <input id={`nc-addr-${id}`} className={l.input}
                autoComplete="off"
                placeholder={chat ? "CH-0001" : "+971 50 000 0001"}
                value={addr} onChange={(e) => setAddr(e.target.value)} />
              <span className={l.note}>{t(chat ? "noticeChannels.mHelpChat"
                : "noticeChannels.mHelpPhone")}</span>
            </div>
            <label className={x.choice}>
              <input type="checkbox" checked={agree}
                onChange={(e) => setAgree(e.target.checked)} />
              <span>{t("noticeChannels.mAgree")}</span>
            </label>
            <div className={l.acts}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                disabled={!agree || addr.trim() === ""} onClick={turnOn}>
                {t("noticeChannels.mTurnOn")}</button>
            </div>
          </>)}
        {c.state === "pending" && (
          <>
            <h3 className={x.h3}>{t("noticeChannels.mConfirmTitle")}</h3>
            <p className={l.note}>{t("noticeChannels.mConfirmHelp")}</p>
            <div className={l.field}>
              <label htmlFor={`nc-typed-${id}`}>
                {t("noticeChannels.mLast4")}</label>
              <input id={`nc-typed-${id}`} className={l.input}
                autoComplete="off" maxLength={4} value={typed}
                onChange={(e) => setTyped(e.target.value)} />
            </div>
            <div className={l.acts}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                disabled={typed.trim().length !== 4} onClick={confirm}>
                {t("noticeChannels.mConfirm")}</button>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={turnOff}>{t("noticeChannels.mTurnOff")}</button>
            </div>
          </>)}
        {c.state === "on" && (
          <div className={l.acts}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={turnOff}>{t("noticeChannels.mTurnOff")}</button>
          </div>)}
        {error !== null && <p className={l.alert} role="alert">
          {t(whyKey(error))}</p>}
      </div>
    </Card>
  );
}

/**
 * `#/notice-channels`: the person's own switches. Each connector is
 * turned on by the person, for their own address, after a confirmation
 * (HR cannot), and turned off at any time. Their own quiet hours sit
 * below. Nothing is sent to anyone: the connectors are Demo connectors.
 */
export function MyPage() {
  const o = useNc();
  const { t, log, me } = o;
  const toast = useToast();
  const mine = windowOf(log, me);
  const [mode, setMode] = useState<"company" | "own">(mine === null
    ? "company" : "own");
  const [quiet, setQuiet] = useState<NcQuiet>(mine ?? o.setting.quiet);
  const [error, setError] = useState<NcCode | null>(null);
  if (!o.own) return <Outside />;
  const saveQuiet = (): void => {
    const step: NcStep = { kind: "quiet", employee: me,
      window: mode === "own" ? quiet : null };
    const why = o.why(step);
    setError(why);
    if (why !== null) return;
    o.add(step);
    toast.show(t("noticeChannels.quietSaved"));
  };
  return (
    <Page>
      <PageHead title={t("noticeChannels.mTitle")}
        lede={t("noticeChannels.mLede")} />
      {!o.on ? (
        <Card as="section" ariaLabel={t("noticeChannels.mTitle")}
          informational>
          <p className={l.note}>{t("noticeChannels.off")}</p>
        </Card>
      ) : (
        <>
          <Card as="section" ariaLabel={t("noticeChannels.mOnlyYou")}
            informational>
            <div className={x.body}>
              <p className={l.note}>{t("noticeChannels.mOnlyYou")}</p>
              <p className={l.note}>{t("noticeChannels.demoLine")}</p>
            </div>
          </Card>
          <div className={x.cols}>
            {NC_CHANNEL_IDS.map((id) => (
              <Connector key={id} id={id} o={o} />))}
          </div>
          <Card as="section" ariaLabel={t("noticeChannels.mQuiet")} container>
            <SectionHeader title={t("noticeChannels.mQuiet")} />
            <div className={x.body}>
              <p className={l.note}>{t("noticeChannels.mQuietHelp")}</p>
              <fieldset className={x.fieldset}>
                <label className={x.choice}>
                  <input type="radio" name="nc-quiet-mode" checked={mode ===
                    "company"} onChange={() => setMode("company")} />
                  <span>{t("noticeChannels.mUseCompany")}</span>
                </label>
                <label className={x.choice}>
                  <input type="radio" name="nc-quiet-mode" checked={mode ===
                    "own"} onChange={() => setMode("own")} />
                  <span>{t("noticeChannels.mOwnHours")}</span>
                </label>
              </fieldset>
              {mode === "own" && (
                <div className={x.row}>
                  <div className={l.field}>
                    <label htmlFor="nc-own-from">
                      {t("noticeChannels.quietFrom")}</label>
                    <input id="nc-own-from" type="time" className={l.input}
                      value={quiet.from} onChange={(e) => setQuiet({ ...quiet,
                        from: e.target.value })} />
                  </div>
                  <div className={l.field}>
                    <label htmlFor="nc-own-to">
                      {t("noticeChannels.quietTo")}</label>
                    <input id="nc-own-to" type="time" className={l.input}
                      value={quiet.to} onChange={(e) => setQuiet({ ...quiet,
                        to: e.target.value })} />
                  </div>
                </div>)}
              <div className={l.acts}>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={saveQuiet}>{t("noticeChannels.saveQuiet")}</button>
              </div>
              {error !== null && <p className={l.alert} role="alert">
                {t(whyKey(error))}</p>}
            </div>
          </Card>
          <Card as="section" ariaLabel={t("noticeChannels.mReplyTitle")}
            informational>
            <SectionHeader title={t("noticeChannels.mReplyTitle")} />
            <div className={x.body}>
              <p className={l.note}>{t("noticeChannels.mReplyHelp")}</p>
              <p className={l.note}>{t("noticeChannels.mMenu")}</p>
            </div>
          </Card>
        </>)}
      <PageFoot />
    </Page>
  );
}
