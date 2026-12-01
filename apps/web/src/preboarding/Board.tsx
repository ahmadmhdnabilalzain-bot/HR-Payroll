import { useState } from "react";
import { personFor } from "../demo/time-off";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { PageHead } from "../ui/templates";
import {
  type DocKind,
  type PrePack,
  linkLive,
  progressOf,
  requiredKinds,
  templateFor,
} from "./model";
import { preEnabled } from "./state";
import { joinerName } from "./joiner";
import { kindWord, stateWord } from "./labels";
import { newToken } from "./token";
import { digestOf } from "../lib/secrets";
import { useW } from "./words";
import s from "./board.module.css";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** `#/preboarding/board`. HR and the general manager only: View refuses
 * every other seat before this renders. */
export function Board() {
  const w = useW();
  const { state } = useDemo();
  const on = preEnabled(state);
  return (
    <div className={s.frame}>
      <PageHead title={w("title")} lede={w("lede")} />
      <Switch on={on} />
      {on ? <Packs /> : (
        <div className={s.item}>
          <p>{w("offTitle")}</p>
          <p className={s.muted}>{w("offBody")}</p>
        </div>
      )}
    </div>
  );
}

function Switch({ on }: { on: boolean }) {
  const w = useW();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const flip = (): void => {
    dispatch({ type: "feature-switch", feature: "preboarding", on: !on,
      by: personFor(data, state.role), role: state.role,
      at: data.people.asOf });
    toast.show(w("saved"));
  };
  return (
    <div className={s.row}>
      <button type="button" className={`${b.btn} ${b.secondary} ${s.hit}`}
        aria-pressed={on} onClick={flip} disabled={state.readOnly}>
        {on ? w("switchOff") : w("switchOn")}
      </button>
    </div>
  );
}

function Packs() {
  const w = useW();
  const { state } = useDemo();
  return (
    <div className={s.frame}>
      <StartForm />
      <h2>{w("packsTitle")}</h2>
      {state.prePacks.length === 0 ? <p className={s.muted}>
        {w("packsEmpty")}</p> : (
        <ul className={s.list}>
          {state.prePacks.map((p) => <PackRow key={p.id} pack={p} />)}
        </ul>
      )}
    </div>
  );
}

function StartForm() {
  const w = useW();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [who, setWho] = useState("");
  const [start, setStart] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const taken = new Set(state.prePacks.filter((p) => !p.revoked)
    .map((p) => p.joinerId));
  const joiners = data.moves.joiners().filter((j) => !taken.has(j.id));
  const submit = (): void => {
    if (!DATE.test(start)) { setErr(w("badDate")); return; }
    const pick = joiners.find((j) => j.id === who) ?? joiners[0];
    if (pick === undefined) { setErr(w("noJoiners")); return; }
    setErr(null);
    // The token is shown once, in this component only. The store keeps
    // its hash, so the link cannot be shown again after this screen.
    const token = newToken();
    dispatch({ type: "pre-start", joinerId: pick.id,
      by: personFor(data, state.role), on: data.people.asOf,
      startDate: start, expiresOn: start, tokenHash: digestOf(token),
      template: templateFor({ jobFamily: "general", nationality: "any" }) });
    setLink(token);
    toast.show(w("saved"));
  };
  return (
    <div className={s.frame}>
      <h2>{w("startTitle")}</h2>
      <p className={s.muted}>{w("startLede")}</p>
      <div className={s.row}>
        <label className={s.field}>{w("joiner")}
          <select value={who} onChange={(e) => setWho(e.target.value)}
            className={s.hit}>
            {joiners.map((j) => <option key={j.id} value={j.id}>
              {j.personName}</option>)}
          </select>
        </label>
        <label className={s.field}>{w("startDate")}
          <input value={start} onChange={(e) => setStart(e.target.value)}
            className={s.hit} inputMode="numeric" />
        </label>
        <button type="button" className={`${b.btn} ${b.primary} ${s.hit}`}
          onClick={submit} disabled={state.readOnly}>{w("start")}</button>
      </div>
      {err !== null && <p role="alert">{err}</p>}
      {link !== null && <LinkOnce token={link} />}
    </div>
  );
}

/** The joiner's link, shown once. Only this component holds the token. */
function LinkOnce({ token }: { token: string }) {
  const w = useW();
  const base = globalThis.location?.href.split("#")[0] ?? "";
  const url = `${base}#/preboarding/join/${token}`;
  return (
    <div className={s.item}>
      <p>{w("linkShownOnce")}</p>
      <label className={s.field}>{w("linkLabel")}
        <input readOnly value={url} className={s.hit}
          onFocus={(e) => e.currentTarget.select()} />
      </label>
    </div>
  );
}

function PackRow({ pack }: { pack: PrePack }) {
  const w = useW();
  const { data, state, dispatch } = useDemo();
  const tpl = templateFor({ jobFamily: "general", nationality: "any" });
  const pr = progressOf(pack, tpl);
  const name = joinerName(data, pack.joinerId);
  const by = personFor(data, state.role);
  const on = data.people.asOf;
  const live = linkLive(pack, on);
  const figures = [
    { text: w("progress", { done: pr.done, of: pr.required }),
      why: w("whyProgress", { of: pr.required }) },
    { text: w("signs", { done: pr.signsDone, of: pr.signsTotal }),
      why: w("whySigns", { of: pr.signsTotal }) },
    { text: `${w("personal")}: ${w(pack.personal !== null
      ? "personalDone" : "personalMissing")}`, why: w("whyDetails") },
    { text: w("reminded", { n: pack.reminders.length }),
      why: w("whyReminders") },
  ];
  return (
    <li className={s.item}>
      <h3>{name}</h3>
      <ul className={s.list}>
        {figures.map((f) => (
          <li key={f.text}>
            <span>{f.text}</span>{" "}
            <span className={s.muted}>{w("why", { what: f.why })}</span>
          </li>
        ))}
      </ul>
      {pack.revoked && <p className={s.muted}>{w("revoked")}</p>}
      {!pack.revoked && !live && <p className={s.muted}>
        {w("linkExpired", { on: pack.expiresOn })}</p>}
      <ul className={s.list}>
        {requiredKinds(tpl).map((k) => {
          const d = pack.docs[k];
          return (
            <li key={k} className={s.row}>
              <span>{kindWord(w, k)}: {stateWord(w, d.state)}</span>
              {d.state === "uploaded" && (
                <>
                  <button type="button" className={`${b.btn} ${b.small}`}
                    onClick={() => dispatch({ type: "pre-verify",
                      id: pack.id, kind: k, by, on })}>{w("verify")}</button>
                  <RejectButton id={pack.id} kind={k} />
                </>
              )}
              {d.reason !== null && <span className={s.muted}>
                {d.reason}</span>}
            </li>
          );
        })}
      </ul>
      <div className={s.row}>
        {live && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            disabled={state.readOnly}
            onClick={() => dispatch({ type: "pre-remind", id: pack.id,
              by, on, note: w("remindNote") })}>{w("remind")}</button>
        )}
        {!pack.revoked && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            disabled={state.readOnly}
            onClick={() => dispatch({ type: "pre-revoke", id: pack.id, by,
              on })}>{w("revoke")}</button>
        )}
      </div>
      <p className={s.muted}>{w("dayOneNotYet")}</p>
    </li>
  );
}

function RejectButton({ id, kind }: { id: string; kind: DocKind }) {
  const w = useW();
  const { data, state, dispatch } = useDemo();
  const [reason, setReason] = useState("");
  const [err, setErr] = useState(false);
  const go = (): void => {
    if (reason.trim() === "") { setErr(true); return; }
    setErr(false);
    dispatch({ type: "pre-reject", id, kind, by: personFor(data, state.role),
      on: data.people.asOf, reason: reason.trim() });
    setReason("");
  };
  return (
    <span className={s.row}>
      <input aria-label={w("reason")} value={reason}
        onChange={(e) => setReason(e.target.value)} className={s.hit} />
      <button type="button" className={`${b.btn} ${b.small}`}
        onClick={go}>{w("reject")}</button>
      {err && <span role="alert">{w("reasonNeeded")}</span>}
    </span>
  );
}
