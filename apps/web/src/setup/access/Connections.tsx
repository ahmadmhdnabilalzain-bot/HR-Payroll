import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import b from "../../ui/button.module.css";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey, T } from "../../i18n/t";
import { featureOn } from "../../feature-switch/mirror";
import { useToast } from "../../ui/Toast";
import { FilterList, KeyValues, RecordTabs } from "../../ui/templates";
import type { AccessData } from "./data";
import { eventInfo } from "./hookEvents";
import { ReceiverPanel, SignedDelivery } from "./HookSigned";
import { NotFound } from "./Users";
import { Status, stampText, useActor } from "./ui";
import s from "./access.module.css";
import { HOOK_SEATS } from "./hookGate";

const BTN2 = `${b.btn} ${b.secondary} ${s.tap}`;
const BTNQ = `${b.btn} ${b.quiet} ${s.tap}`;
const hookHref = (...r: string[]): string =>
  hrefOf("setup", "connections", "hooks", ...r);

/** S30: keys other software uses to read data. Always masked. */
export function Keys(p: { d: AccessData }) {
  const { data, state, dispatch } = useDemo();
  const actor = useActor();
  const toast = useToast();
  const { t } = useLocale();
  const revoked = (id: string): boolean => state.keysRevoked[id] !== undefined;
  /** Revoke and restore both write to the audit trail (append only:
   * an undo adds a "restored" entry, it never removes one). */
  const log = (k: { id: string; name: string }, on: boolean): void =>
    dispatch({ type: "audit-append", entry: {
      action: on ? "access.api-key-revoked" : "access.api-key-restored",
      area: "access", actorId: personFor(data, state.role),
      on: data.payCalendar().asOf,
      subject: { kind: "api-key", id: k.id, label: k.name },
      summary: `${actor.name} ${on ? "revoked" : "restored"} the API ` +
        `key "${k.name}".` } });
  const restore = (k: { id: string; name: string }): void => {
    dispatch({ type: "key-restore", id: k.id });
    log(k, false);
  };
  return (
    <FilterList title={t("swSetup.keysTitle")}
      lede={t("swSetup.keysLede")}
      rows={p.d.keys} rowKey={(k) => k.id}
      searchText={(k) => `${k.name} ${k.scopesText}`}
      segments={[{ id: "all", label: t("swSetup.shAll"), match: () => true },
        { id: "active", label: t("swSetup.keysSegActive"),
          match: (k) => !revoked(k.id) },
        { id: "revoked", label: t("swSetup.keysSegRevoked"),
          match: (k) => revoked(k.id) }]}
      columns={[{ key: "n", label: t("swSetup.shName"),
          render: (k) => k.name },
        { key: "k", label: t("swSetup.keysColKey"), render: (k) => (
          <span className={s.mono} dir="ltr">{k.masked}</span>) },
        { key: "s", label: t("swSetup.keysColCan"),
          render: (k) => k.scopesText },
        { key: "u", label: t("swSetup.keysColLastUsed"),
          render: (k) => k.lastUsedText },
        { key: "c", label: t("swSetup.keysColCalls"), end: true,
          render: (k) => k.callsLast30Days },
        { key: "a", label: t("swSetup.shStatus"), end: true,
          render: (k) => {
          const r = state.keysRevoked[k.id];
          return r === undefined ? (
            <span className={s.itemEnd}>
              <Status tone="ok">{t("swSetup.keysSegActive")}</Status>
              <button type="button" className={BTN2}
                onClick={() => {
                  dispatch({ type: "key-revoke", id: k.id,
                    stamp: actor.stamp() });
                  log(k, true);
                  toast.show(t("swSetup.keysRevokedToast", { name: k.name }),
                    () => restore(k));
                }}>{t("swSetup.keysRevoke")}</button>
            </span>
          ) : (
            <span className={s.itemEnd}>
              <Status tone="none">{t("swSetup.keysRevokedBy",
                { by: r.by, on: r.on })}</Status>
              <button type="button" className={BTNQ}
                onClick={() => restore(k)}>{t("swSetup.shUndo")}</button>
            </span>
          );
        } }]}
      empty={t("swSetup.keysEmpty")} />
  );
}

/** S31: where events are sent, and whether the last one got through. */
export function Hooks(p: { d: AccessData }) {
  const { t } = useLocale();
  return (
    <FilterList title={t("swSetup.hooksTitle")}
      lede={t("swSetup.hooksLede")}
      rows={p.d.hooks} rowKey={(h) => h.id}
      rowHref={(h) => hookHref(h.id)} searchText={(h) => h.name}
      columns={[{ key: "n", label: t("swSetup.shName"),
        render: (h) => h.name },
        { key: "e", label: t("swSetup.shSends"), render: (h) =>
          h.events.map((e) => eventText(e, t)).join(", ") },
        { key: "s", label: t("swSetup.hooksColLast"), render: (h) => (
          <Status tone={h.status === "failing" ? "danger" : "ok"}>
            {h.status === "failing" ? t("swSetup.hooksFailing")
              : t("swSetup.hooksWorking")}
          </Status>) },
        { key: "t", label: t("swSetup.hooksColLastAt"), end: true,
          render: (h) => h.deliveries.at(-1)?.atText
            ?? t("swSetup.hooksNoEvents") }]}
      empty={t("swSetup.hooksEmpty")} />
  );
}

const EVENT: Record<string, MessageKey> = {
  "payrun.approved": "swSetup.hookEvPayrun",
  "employee.created": "swSetup.hookEvEmployee",
};
const eventText = (id: string, t: T): string => {
  const k = EVENT[id] ?? eventInfo(id)?.name;
  return k === undefined ? id : t(k);
};

const OUTCOME: Record<string, MessageKey> = {
  delivered: "swSetup.hookOutDelivered",
  retried: "swSetup.hookOutRetried", failed: "swSetup.hookOutFailed" };

const outcomeText = (o: string, t: T): string => {
  const k = OUTCOME[o];
  return k === undefined ? o : t(k);
};

/** A failed delivery is tried again on this schedule (server rule). */
const RETRY_NOTE = "webhookDemo.retryNote";

export function HookRecord(p: { d: AccessData; id: string; tab: string;
  onTab(t: string): void }) {
  const h = p.d.hooks.find((x) => x.id === p.id);
  const { state, dispatch } = useDemo();
  const actor = useActor();
  const toast = useToast();
  const { t } = useLocale();
  if (h === undefined) {
    return <NotFound back={hrefOf("setup", "connections", "hooks")} />;
  }
  // The signed-delivery tab and replay are new: off with the switch,
  // and for HR and the General manager only (the IT manager keeps the
  // endpoint and its deliveries as they were).
  const webhooksOn = featureOn("webhooks") &&
    HOOK_SEATS.includes(state.role);
  return (
    <RecordTabs title={h.name}
      lede={h.statusText}
      back={{ label: t("swSetup.hooksTitle"), href: hrefOf("setup",
        "connections",
        "hooks") }}
      stats={[{ label: t("swSetup.shStatus"), value: h.status === "failing"
        ? t("swSetup.hooksFailing") : t("swSetup.hooksWorking") },
      { label: t("swSetup.hookStatDeliveries"),
        value: h.deliveries.length },
      { label: t("swSetup.shSends"),
        value: h.events.map((e) => eventText(e, t)).join(", ") }]}
      tab={p.tab === "settings" || (webhooksOn && p.tab === "signed")
        ? p.tab : "deliveries"}
      onTab={p.onTab}
      tabs={[{ id: "deliveries", label: t("swSetup.hookStatDeliveries"),
        render: () => (
        <ul className={s.panel}>
          {[...h.deliveries].reverse().map((x) => {
            const again = state.hooksResent[x.id];
            const replayed = state.hooksReplayed[x.id];
            return (
              <li key={x.id} className={s.item}>
                <span className={s.itemMain}>
                  <span>{t("swSetup.hookEvAt", {
                    event: eventText(x.eventAction, t),
                    at: x.atText })}</span>
                  <small>
                    {x.note} {x.attempts > 1
                      ? t("swSetup.hookAttempts", { count: x.attempts })
                      : ""}
                    {again !== undefined && t("swSetup.hookSentAgain",
                      { stamp: stampText(again) })}
                    {replayed !== undefined && " " + t(
                      "webhookDemo.replayStamp",
                      { stamp: stampText(replayed) })}
                    {x.outcome === "failed" && " " + t(RETRY_NOTE)}
                  </small>
                </span>
                <span className={s.itemEnd}>
                  <Status tone={x.outcome === "failed" ? "danger"
                    : "ok"}>{outcomeText(x.outcome, t)}</Status>
                  {x.outcome === "failed" && (again === undefined ? (
                    <button type="button" className={BTN2}
                      onClick={() => {
                        dispatch({ type: "hook-resend", id: x.id,
                          stamp: actor.stamp() });
                        toast.show(t("swSetup.hookQueued"), () => dispatch(
                          { type: "hook-unresend", id: x.id }));
                      }}>{t("swSetup.hookSendAgain")}</button>
                  ) : (
                    <button type="button" className={BTNQ}
                      onClick={() => dispatch({ type: "hook-unresend",
                        id: x.id })}>{t("swSetup.shUndo")}</button>
                  ))}
                  {webhooksOn && <button type="button" className={BTNQ}
                    onClick={() => {
                      dispatch({ type: "hook-replay", id: x.id,
                        stamp: actor.stamp() });
                      toast.show(t("webhookDemo.replayDone"));
                    }}>{t("webhookDemo.replayBtn")}</button>}
                </span>
              </li>
            );
          })}
        </ul>) },
      ...(webhooksOn ? [{ id: "signed", label: t("webhookDemo.signTab"),
        render: () => (
        <>
          <SignedDelivery h={h} />
          <ReceiverPanel h={h} />
        </>) }] : []),
      { id: "settings", label: t("swSetup.hookTabSettings"), render: () => (
        <KeyValues items={[{ label: t("swSetup.hookAddress"), value: (
          <span className={s.mono} dir="ltr">{h.url}</span>) },
        { label: t("swSetup.hookSecret"), value: (
          <span className={s.mono} dir="ltr">{h.secretMasked}</span>) },
        { label: t("swSetup.shSends"),
          value: h.events.map((e) => eventText(e, t)).join(", ") },
        { label: t("swSetup.shAdded"), value: t("swSetup.hookAddedBy", {
          at: h.createdText,
          name: p.d.names[h.createdById] ?? "" }) }]} />) }]} />
  );
}
