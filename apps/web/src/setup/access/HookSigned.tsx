import { useEffect, useState } from "react";
import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import { useMaskText } from "../../ui/mask";
import b from "../../ui/button.module.css";
import { KeyValues } from "../../ui/templates";
import { wireOf, type Wire } from "./hookEvents";
import { demoSecretFor, signatureFor, signatureMatches }
  from "./hookSign";
import type { HookRow } from "./hookList";
import s from "./access.module.css";

type Delivery = HookRow["deliveries"][number];
type Verdict = "match" | "no" | "nosub" | null;

/** The signature header for one stored delivery, or null without crypto. */
function useSignature(hookId: string, w: Wire | null): string | null {
  const [sig, setSig] = useState<string | null>(null);
  const key = w === null ? "" : `${hookId}|${w.id}|${w.ts}|${w.body}`;
  useEffect(() => {
    let live = true;
    if (w !== null) {
      void signatureFor(demoSecretFor(hookId), w.id, w.ts, w.body)
        .then((v) => { if (live) setSig(v); });
    }
    return () => { live = false; };
    // The wire is fully named by key; the effect runs once per key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return sig;
}

/** The headers and body as sent, and a check of one delivery's sign. */
export function SignedDelivery(p: { h: HookRow }) {
  const { t } = useLocale();
  const mask = useMaskText();
  const list = [...p.h.deliveries].reverse();
  const [pick, setPick] = useState("");
  const [tamper, setTamper] = useState(false);
  const [verdict, setVerdict] = useState<Verdict>(null);
  const x: Delivery | undefined = list.find((d) => d.id === pick)
    ?? list[0];
  const w = x === undefined ? null : wireOf(x);
  const sig = useSignature(p.h.id, w);
  if (x === undefined || w === null) {
    return <p className={s.sub}>{t("webhookDemo.receiverEmpty")}</p>;
  }
  const verify = async (): Promise<void> => {
    if (sig === null) { setVerdict("nosub"); return; }
    const body = tamper ? w.body.replace("cmp-demo", "cmp-dem0") : w.body;
    const ok = await signatureMatches(demoSecretFor(p.h.id), w.id, w.ts,
      body, sig);
    setVerdict(ok === null ? "nosub" : ok ? "match" : "no");
  };
  const headers = [...w.headers,
    { name: "x-webhook-signature", value: sig ?? "v1=" }];
  return (
    <div>
      <p className={s.sub}>{t("webhookDemo.signLede")}</p>
      <p><a href={hrefOf("setup", "connections", "events")}>
        {t("webhookDemo.evTitle")}</a></p>
      <label className={s.item}>
        <span>{t("webhookDemo.signPick")}</span>
        <select value={x.id} onChange={(e) => { setPick(e.target.value);
          setVerdict(null); }}>
          {list.map((d) => <option key={d.id} value={d.id}>
            {d.atText}</option>)}
        </select>
      </label>
      <KeyValues items={headers.map((h) => ({ label: h.name,
        value: <span className={s.mono} dir="ltr">{h.value}</span> }))} />
      <p className={s.sub}>{t("webhookDemo.signBody")}</p>
      <pre className={s.mono} dir="ltr">{mask(w.body)}</pre>
      <p className={s.sub}>{t("webhookDemo.signHow")}</p>
      <label className={s.item}>
        <input type="checkbox" checked={tamper} onChange={(e) => {
          setTamper(e.target.checked); setVerdict(null); }} />
        <span>{t("webhookDemo.signTamper")}</span>
      </label>
      <button type="button" className={`${b.btn} ${b.secondary} ${s.tap}`}
        onClick={() => void verify()}>
        {t("webhookDemo.signVerify")}
      </button>
      {verdict !== null && <p role="status">{t(verdict === "match"
        ? "webhookDemo.signMatches" : verdict === "no"
          ? "webhookDemo.signNoMatch" : "webhookDemo.signNoSubtle")}</p>}
      <p className={s.sub}>{t("webhookDemo.signNote")}</p>
    </div>
  );
}

/** What the endpoint received in the demo. Nothing is sent. */
export function ReceiverPanel(p: { h: HookRow }) {
  const { t } = useLocale();
  const mask = useMaskText();
  const recent = [...p.h.deliveries].reverse().slice(0, 3);
  return (
    <section>
      <h3 className={s.blockTitle}>{t("webhookDemo.receiverTitle")}</h3>
      <p className={s.sub}>{t("webhookDemo.receiverLede")}</p>
      {recent.length === 0 ? <p className={s.sub}>
        {t("webhookDemo.receiverEmpty")}</p> : (
        <ul className={s.panel}>
          {recent.map((x) => {
            const w = wireOf(x);
            return (
              <li key={x.id} className={s.item}>
                <span className={s.itemMain}>
                  <span>{t("webhookDemo.receiverAt")}: {x.atText}</span>
                  <small className={s.mono} dir="ltr">
                    {w.headers.map((h) => `${h.name}: ${h.value}`)
                      .join("\n")}
                  </small>
                  <pre className={s.mono} dir="ltr">{mask(w.body)}</pre>
                </span>
                <span className={s.itemEnd}>
                  {t("webhookDemo.receiverStatus", { code: x.httpStatus })}
                </span>
              </li>
            );
          })}
        </ul>)}
    </section>
  );
}
