import { useEffect, useState } from "react";
import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import { useMaskText } from "../../ui/mask";
import b from "../../ui/button.module.css";
import { Card, SectionHeader, StatusChip, type KitTone } from "../../ui/kit";
import { KeyValues } from "../../ui/templates";
import { digestOf } from "../../lib/secrets";
import { wireOf, type Wire } from "./hookEvents";
import { signatureFor, signatureMatches } from "./hookSign";
import type { HookRow } from "./hookList";
import m from "./hookAccess.module.css";

type Delivery = HookRow["deliveries"][number];
type Verdict = "match" | "no" | "nosub" | "wrong" | "nosecret" | null;

/**
 * The signature header for one stored delivery, or null without crypto.
 * It needs the secret the user pasted; the secret is never derived.
 */
function useSignature(secret: string | null, w: Wire | null): string | null {
  const [sig, setSig] = useState<string | null>(null);
  const key = w === null || secret === null
    ? "" : `${secret}|${w.id}|${w.ts}|${w.body}`;
  useEffect(() => {
    let live = true;
    if (w !== null && secret !== null) {
      void signatureFor(secret, w.id, w.ts, w.body)
        .then((v) => { if (live) setSig(v); });
    } else setSig(null);
    return () => { live = false; };
    // The wire is fully named by key; the effect runs once per key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return sig;
}

/**
 * The headers and body as sent, and a check of one delivery's sign. The
 * signing secret is shown only once, when the endpoint is added, so the
 * check asks the user to paste it. Its digest must match the stored one.
 */
export function SignedDelivery(p: { h: HookRow }) {
  const { t } = useLocale();
  const mask = useMaskText();
  const list = [...p.h.deliveries].reverse();
  const [pick, setPick] = useState("");
  const [tamper, setTamper] = useState(false);
  const [typed, setTyped] = useState("");
  const [verdict, setVerdict] = useState<Verdict>(null);
  const x: Delivery | undefined = list.find((d) => d.id === pick)
    ?? list[0];
  const w = x === undefined ? null : wireOf(x);
  const secret = typed.trim();
  const accepted = p.h.secretDigest !== undefined && secret !== ""
    && digestOf(secret) === p.h.secretDigest ? secret : null;
  const sig = useSignature(accepted, w);
  if (x === undefined || w === null) {
    return <p className={m.sub}>{t("webhookDemo.receiverEmpty")}</p>;
  }
  const verify = async (): Promise<void> => {
    if (p.h.secretDigest === undefined) { setVerdict("nosecret"); return; }
    if (accepted === null) { setVerdict("wrong"); return; }
    if (sig === null) { setVerdict("nosub"); return; }
    const body = tamper ? w.body.replace("cmp-demo", "cmp-dem0") : w.body;
    const ok = await signatureMatches(accepted, w.id, w.ts, body, sig);
    setVerdict(ok === null ? "nosub" : ok ? "match" : "no");
  };
  const headers = [...w.headers,
    { name: "x-webhook-signature", value: sig ?? "v1=" }];
  return (
    <Card container variant="flat" pad="md">
      <div className={m.stack}>
        <p className={m.sub}>{t("webhookDemo.signLede")}</p>
        <p><a href={hrefOf("setup", "connections", "events")}>
          {t("webhookDemo.evTitle")}</a></p>
        <label className={m.field}>
          <span>{t("webhookDemo.signPick")}</span>
          <select value={x.id} onChange={(e) => { setPick(e.target.value);
            setVerdict(null); }}>
            {list.map((d) => <option key={d.id} value={d.id}>
              {d.atText}</option>)}
          </select>
        </label>
        <KeyValues items={headers.map((h) => ({ label: h.name,
          value: <span className={m.mono} dir="ltr">{h.value}</span> }))} />
        <p className={m.sub}>{t("webhookDemo.signBody")}</p>
        <pre className={m.pre} dir="ltr">{mask(w.body)}</pre>
        <p className={m.sub}>{t("webhookDemo.signHow")}</p>
        {p.h.secretDigest === undefined ? (
          <p className={m.sub}>{t("webhookDemo.signNoSecret")}</p>
        ) : (
          <label className={m.field}>
            <span>{t("webhookDemo.signPaste")}</span>
            <input type="password" autoComplete="off" dir="ltr" value={typed}
              onChange={(e) => { setTyped(e.target.value);
                setVerdict(null); }}
            />
          </label>
        )}
        <label className={m.check}>
          <input type="checkbox" checked={tamper} onChange={(e) => {
            setTamper(e.target.checked); setVerdict(null); }} />
          <span>{t("webhookDemo.signTamper")}</span>
        </label>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => void verify()}>
          {t("webhookDemo.signVerify")}
        </button>
        {verdict !== null && (
          <p role="status">
            <StatusChip tone={VERDICT_TONE[verdict]}>
              {t(VERDICT_KEY[verdict])}</StatusChip>
          </p>
        )}
        <p className={m.sub}>{t("webhookDemo.signNote")}</p>
      </div>
    </Card>
  );
}

const VERDICT_KEY = {
  match: "webhookDemo.signMatches", no: "webhookDemo.signNoMatch",
  nosub: "webhookDemo.signNoSubtle", wrong: "webhookDemo.signWrong",
  nosecret: "webhookDemo.signNoSecret",
} as const;

/** Each verdict's status tone: a match is positive, a failure critical. */
const VERDICT_TONE: Record<Exclude<Verdict, null>, KitTone> = {
  match: "positive", no: "critical", nosub: "attention",
  wrong: "critical", nosecret: "attention",
};

/** What the endpoint received in the demo. Nothing is sent. */
export function ReceiverPanel(p: { h: HookRow }) {
  const { t } = useLocale();
  const mask = useMaskText();
  const recent = [...p.h.deliveries].reverse().slice(0, 3);
  return (
    <Card as="section" labelledBy="hook-receiver-title" pad="none"
      container>
      <div className={m.head}>
        <SectionHeader level={3} id="hook-receiver-title"
          title={t("webhookDemo.receiverTitle")} />
        <p className={m.sub}>{t("webhookDemo.receiverLede")}</p>
      </div>
      {recent.length === 0 ? (
        <p className={m.empty}>{t("webhookDemo.receiverEmpty")}</p>
      ) : (
        <ul className={m.list}>
          {recent.map((x) => {
            const w = wireOf(x);
            const code = Number(x.httpStatus);
            const ok = code >= 200 && code < 300;
            return (
              <li key={x.id} className={m.row}>
                <span className={m.main}>
                  <span>{t("webhookDemo.receiverAt")}: {x.atText}</span>
                  <small className={m.headers} dir="ltr">
                    {w.headers.map((h) => `${h.name}: ${h.value}`)
                      .join("\n")}
                  </small>
                  <pre className={m.pre} dir="ltr">{mask(w.body)}</pre>
                </span>
                <span className={m.end}>
                  <StatusChip tone={ok ? "positive" : "critical"} quiet>
                    {t("webhookDemo.receiverStatus", { code: x.httpStatus })}
                  </StatusChip>
                </span>
              </li>
            );
          })}
        </ul>)}
    </Card>
  );
}
