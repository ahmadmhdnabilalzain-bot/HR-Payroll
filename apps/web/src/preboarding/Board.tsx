import { useState } from "react";
import { personFor } from "../demo/time-off";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { PageHead } from "../ui/templates";
import {
  type DocKind,
  type PrePack,
  progressOf,
  requiredKinds,
  templateFor,
} from "./model";
import { preEnabled } from "./state";
import { type W, useW } from "./words";
import s from "./board.module.css";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** FNV-1a 32-bit. Demo only: the real build hashes with SHA-256 on the
 * server, as the PRO portal does. Only the hash is stored. */
export function demoHash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** A random link token. The caller passes it to the store; reducers
 * never draw randomness. */
export function newToken(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return `pre_${Array.from(bytes, (x) => x.toString(16)
    .padStart(2, "0")).join("")}`;
}

const kindWord = (w: W, k: DocKind): string => w(
  ({ passport: "kindPassport", "visa-page": "kindVisa",
    "emirates-id": "kindEid", photo: "kindPhoto",
    certificate: "kindCert", "bank-letter": "kindBank" } as const)[k]);

/** `#/preboarding/board`. HR and the general manager only. */
export function Board() {
  const w = useW();
  const { state } = useDemo();
  if (state.role !== "hr" && state.role !== "gm") {
    return (
      <div className={s.frame}>
        <PageHead title={w("title")} />
        <p className={s.muted}>{w("outside")}</p>
      </div>
    );
  }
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
    dispatch({ type: "pre-settings", by: personFor(data, state.role),
      on: data.people.asOf, enabled: !on });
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
  const taken = new Set(state.prePacks.filter((p) => !p.revoked)
    .map((p) => p.joinerId));
  const joiners = data.moves.joiners().filter((j) => !taken.has(j.id));
  const submit = (): void => {
    if (!DATE.test(start)) { setErr(w("badDate")); return; }
    const pick = joiners.find((j) => j.id === who) ?? joiners[0];
    if (pick === undefined) { setErr(w("noJoiners")); return; }
    setErr(null);
    dispatch({ type: "pre-start", joinerId: pick.id,
      by: personFor(data, state.role), on: data.people.asOf,
      startDate: start, expiresOn: start, tokenHash: demoHash(newToken()),
      template: templateFor({ jobFamily: "general", nationality: "any" }) });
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
    </div>
  );
}

function PackRow({ pack }: { pack: PrePack }) {
  const w = useW();
  const { data, state, dispatch } = useDemo();
  const tpl = templateFor({ jobFamily: "general", nationality: "any" });
  const pr = progressOf(pack, tpl);
  const name = data.people.people().find((x) => x.id === pack.joinerId)
    ?.name.en ?? pack.joinerId;
  const by = personFor(data, state.role);
  const on = data.people.asOf;
  return (
    <li className={s.item}>
      <h3>{name}</h3>
      <p className={s.muted}>{w("progress", { done: pr.done,
        of: pr.required })} · {w("signs", { done: pr.signsDone,
        of: pr.signsTotal })}</p>
      <ul className={s.list}>
        {requiredKinds(tpl).map((k) => {
          const d = pack.docs[k];
          return (
            <li key={k} className={s.row}>
              <span>{kindWord(w, k)}: {d.state}</span>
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
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => dispatch({ type: "pre-remind", id: pack.id,
            by, on, note: w("remindNote") })}>{w("remind")}</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => dispatch({ type: "pre-revoke", id: pack.id, by,
            on })}>{w("revoke")}</button>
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
