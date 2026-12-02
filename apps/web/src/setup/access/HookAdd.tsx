import { useState } from "react";
import { hrefOf, navigate } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { useToast } from "../../ui/Toast";
import { PageHead } from "../../ui/templates";
import type { AccessData } from "./data";
import { EVENT_INFO } from "./hookEvents";
import { maskSecret, newWebhookSecret } from "./hookSign";
import { digestOf } from "../../lib/secrets";
import { canAddHook } from "./hookList";
import { urlProblem, type UrlProblem } from "./hookUrl";
import { useActor } from "./ui";
import m from "./hookAccess.module.css";

const BTN = `${b.btn} ${b.primary}`;
const BTN2 = `${b.btn} ${b.secondary}`;
const MAX_EVENTS = 6;

const URL_KEY: Record<UrlProblem, MessageKey> = {
  notUrl: "webhookDemo.errNotUrl", notHttps: "webhookDemo.errNotHttps",
  local: "webhookDemo.errLocal", private: "webhookDemo.errPrivate",
};

interface Pending { id: string; name: string; url: string;
  events: string[]; secret: string }

/**
 * The add-endpoint flow. A random secret is made here, once, and shown
 * in the panel below the form. Confirming it adds the endpoint; the store
 * then holds only the digest and the masked form. The secret lives in this
 * component's state until confirmed, and nothing is sent to the address.
 */
export function HookAdd(p: { d: AccessData }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const actor = useActor();
  const toast = useToast();
  const [name, setName] = useState(() => t("webhookDemo.nameDefault",
    { n: p.d.hooks.length + 1 }));
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<string[]>([]);
  const [error, setError] = useState<MessageKey | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const full = !canAddHook(p.d.hooks.length);

  const submit = (): void => {
    const problem = urlProblem(url);
    if (problem !== null) { setError(URL_KEY[problem]); return; }
    if (events.length === 0) { setError("webhookDemo.errEventsMin"); return; }
    if (events.length > MAX_EVENTS) {
      setError("webhookDemo.errEventsMax"); return;
    }
    const id = `hook-n${p.d.hooks.length + 1}`;
    const secret = newWebhookSecret();
    setError(null);
    dispatch({ type: "hook-secret-shown", id, stamp: actor.stamp() });
    setPending({ id, name: name.trim(), url: url.trim(), events, secret });
  };

  const confirm = (pd: Pending): void => {
    dispatch({ type: "hook-add", hook: { id: pd.id, name: pd.name,
      url: pd.url, events: pd.events, secretMasked: maskSecret(pd.secret),
      secretDigest: digestOf(pd.secret), byId: personFor(data, state.role),
      stamp: { ...actor.stamp(), on: data.payCalendar().asOf } } });
    toast.show(t("webhookDemo.addAdded"));
    setPending(null);
    navigate("setup", "connections", "hooks", pd.id);
  };

  const copy = (secret: string): void => {
    try {
      void navigator.clipboard.writeText(secret).then(() => setCopied(true),
        () => setCopied(false));
    } catch {
      setCopied(false);
    }
  };

  if (pending !== null) {
    return (
      <>
      <PageHead title={t("webhookDemo.addTitle")}
        back={{ label: t("swSetup.hooksTitle"),
          href: hrefOf("setup", "connections", "hooks") }} />
      <Card as="section" labelledBy="hook-secret-title" container pad="md">
        <SectionHeader level={2} id="hook-secret-title"
          title={t("webhookDemo.secretTitle")} />
        <div className={m.stack}>
          <p className={m.sub}>{t("webhookDemo.secretOnce")}</p>
          <p className={m.pre} dir="ltr">{pending.secret}</p>
          <button type="button" className={BTN2}
            onClick={() => copy(pending.secret)}>
            {copied ? t("webhookDemo.secretCopied")
              : t("webhookDemo.secretCopy")}
          </button>
          <label className={m.check}>
            <input type="checkbox" checked={saved}
              onChange={(e) => setSaved(e.target.checked)} />
            <span>{t("webhookDemo.secretSaved")}</span>
          </label>
          <button type="button" className={BTN} disabled={!saved}
            onClick={() => confirm(pending)}>
            {t("webhookDemo.secretDone")}
          </button>
        </div>
      </Card>
      </>
    );
  }

  if (full) return <p className={m.sub}>{t("webhookDemo.addFull")}</p>;

  return (
    <>
    <PageHead title={t("webhookDemo.addTitle")}
      back={{ label: t("swSetup.hooksTitle"),
        href: hrefOf("setup", "connections", "hooks") }} />
    <Card container pad="md">
      <form className={m.stack} onSubmit={(e) => { e.preventDefault();
        submit(); }}>
        <p className={m.sub}>{t("webhookDemo.addLede")}</p>
        <label className={m.field}>
          <span>{t("webhookDemo.addName")}</span>
          <input type="text" value={name}
            onChange={(e) => setName(e.target.value)} />
        </label>
        <label className={m.field}>
          <span>{t("webhookDemo.addUrl")}</span>
          <input type="url" dir="ltr" value={url}
            onChange={(e) => setUrl(e.target.value)} />
        </label>
        <p className={m.sub}>{t("webhookDemo.addUrlRule")}</p>
        <fieldset className={m.fieldset}>
          <legend className={m.legend}>{t("webhookDemo.addEvents")}</legend>
          <p className={m.sub}>{t("webhookDemo.addEventsRule")}</p>
          {EVENT_INFO.filter((e) => e.type !== "ping").map((e) => {
            const on = events.includes(e.type);
            const off = !on && events.length >= MAX_EVENTS;
            return (
              <label key={e.type} className={m.check}>
                <input type="checkbox" checked={on} disabled={off}
                  onChange={(ev) => setEvents(ev.target.checked
                    ? [...events, e.type]
                    : events.filter((x) => x !== e.type))} />
                <span>{t(e.name)}</span>
              </label>
            );
          })}
        </fieldset>
        {error !== null && <p className={m.error} role="alert">
          {t(error)}</p>}
        <button type="submit" className={BTN}>
          {t("webhookDemo.addSubmit")}
        </button>
      </form>
    </Card>
    </>
  );
}
