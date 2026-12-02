import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { cleanReason } from "../demo/decline-reason";
import { DeclineControl } from "../ui/decline/DeclineControl";
import b from "../ui/button.module.css";
import { Empty } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { WhyLine, useAcct } from "./bits";
import { categoryName, claimsOf } from "./claims";
import type { MapEnv } from "./mapEnv";
import { mapItems, waitingMapAsks, type MapChange } from "./mapLog";
import { whyNot } from "./state";
import { useSay, type Say, type WordKey } from "./words";
import s from "./ledger.module.css";

/** One change in words: "Meals: account 6640 Meals and subsistence". */
export function useDescribe(): (c: MapChange, labelOf: (code: string)
  => string) => string {
  const say = useSay();
  const acct = useAcct();
  return (c, labelOf) => {
    if (c.key === "map.fallback.account") {
      return c.to === null ? say("em.change.fallbackBack")
        : say("em.change.fallback", { account: acct(String(c.to)) });
    }
    const m = /^map\.(.+)\.(account|vat|receipt|route|d17case)$/
      .exec(c.key);
    if (m === null) return c.key;
    const [, code = "", field = ""] = m;
    const category = labelOf(code);
    const value = c.to === null ? "" : field === "account"
      ? acct(String(c.to)) : field === "vat"
        ? say(`em.vat.${String(c.to)}` as WordKey)
        : field === "receipt" ? say(c.to === true ? "em.receipt.yes"
          : "em.receipt.no") : field === "route"
          ? say(`em.route.${String(c.to)}` as WordKey) : String(c.to);
    const text = say(`em.change.${field}` as WordKey,
      { category, account: value, value });
    return c.to === null ? say("em.change.back", { what: text }) : text;
  };
}

/** The word for a category: ours, or the claim's own label. */
export function useLabelOf(env: MapEnv, extra: ReadonlyMap<string,
  string>): (code: string) => string {
  const { lang } = useLocale();
  return (code) => categoryName(code, lang) ?? extra.get(code) ?? code;
}

function Decide(p: { seq: number; env: MapEnv }) {
  const { env, seq } = p;
  const say = useSay();
  const toast = useToast();
  if (!env.canDecide) return null;
  const claims = claimsOf(env.d, env.s, null).map((c) => c.id);
  const base = { of: seq, by: env.me, on: env.today, claims };
  const sign = whyNot(env.s.ledgerLog, { kind: "map-decide", ...base,
    verdict: "sign", note: "" });
  return (
    <>
      <div className={s.acts}>
        <DeclineControl label={say("em.decline")}
          className={`${b.btn} ${b.secondary}`}
          title={say("em.declineTitle")}
          submitLabel={say("em.declineSubmit")}
          onDecline={(reason) => {
            env.log({ kind: "map-decide", of: seq, verdict: "decline",
              note: cleanReason(reason), claims });
            toast.show(say("em.declined"));
          }} />
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={sign !== null} onClick={() => {
            env.log({ kind: "map-decide", of: seq, verdict: "sign",
              note: "", claims });
            toast.show(say("em.signed"));
          }}>{say("em.sign")}</button>
      </div>
      <WhyLine why={sign} say={say} />
    </>
  );
}

/** Requests waiting for a second person, and what was decided. */
export function MapWaiting(p: { env: MapEnv; labelOf: (code: string)
  => string }) {
  const { env, labelOf } = p;
  const say: Say = useSay();
  const { lang } = useLocale();
  const describe = useDescribe();
  const waiting = waitingMapAsks(env.s.ledgerLog);
  const asks = mapItems(env.s.ledgerLog);
  const decided = asks.flatMap((e) => e.kind === "map-decide" ? [e] : []);
  const nameOf = (id: string): string => env.d.employee(id).name.en;
  const askOf = (seq: number) => asks.find((e) => e.kind === "map-ask" &&
    e.seq === seq);
  return (
    <>
      {waiting.length > 0 && (
        <section className={s.card} aria-label={say("em.waiting.title")}>
          <h2 className={s.h2}>{say("em.waiting.title")}</h2>
          <ul className={s.list}>
            {waiting.map((a) => (
              <li key={a.seq} className={s.item}>
                <span className={s.itemMain}>
                  <span>{say("em.waiting.by", { name: nameOf(a.by),
                    date: formatDate(a.on, lang), reason: a.reason })}
                  </span>
                  {a.changes.map((c) => (
                    <span key={c.key} className={s.note}>
                      {describe(c, labelOf)}</span>))}
                </span>
                <Decide seq={a.seq} env={env} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className={s.card} aria-label={say("em.history.title")}
        data-static="">
        <h2 className={s.h2}>{say("em.history.title")}</h2>
        {decided.length === 0 ? (
          <Empty compact title={say("em.history.none")} />
        ) : (
          <ul className={s.list}>
            {decided.map((e) => {
              const a = askOf(e.of);
              if (a === undefined || a.kind !== "map-ask") return null;
              return (
                <li key={e.seq} className={s.item}>
                  <span className={s.itemMain}>
                    {a.changes.map((c) => (
                      <span key={c.key}>{describe(c, labelOf)}</span>))}
                    <span className={s.note}>{say("em.waiting.by", {
                      name: nameOf(a.by), date: formatDate(a.on, lang),
                      reason: a.reason })}</span>
                    <span className={s.note}>{e.verdict === "sign"
                      ? say("em.history.signed", { name: nameOf(e.by),
                        date: formatDate(e.on, lang) })
                      : say("em.history.declined", { name: nameOf(e.by),
                        date: formatDate(e.on, lang), note: e.note })}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
