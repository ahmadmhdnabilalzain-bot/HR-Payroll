import { useState } from "react";
import { personFor } from "../demo/time-off";
import { useDemo } from "../demo/state";
import { Button } from "../ui/Button";
import {
  Card,
  type KitTone,
  ProgressBar,
  SectionHeader,
  StatusChip,
} from "../ui/kit";
import { useToast } from "../ui/Toast";
import { PageHead } from "../ui/templates";
import {
  type DocKind,
  type DocState,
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

/** The mark and tint of each paper's state; the word says it too. */
const DOC_TONE: Record<DocState, KitTone> = { missing: "attention",
  uploaded: "info", verified: "positive", rejected: "critical" };

/** `#/preboarding/board`. HR and the general manager only: View refuses
 * every other seat before this renders. */
export function Board() {
  const w = useW();
  const { state } = useDemo();
  const on = preEnabled(state);
  return (
    <div className={s.page}>
      <PageHead title={w("title")} lede={w("lede")} />
      <Switch on={on} />
      {on ? <Packs /> : (
        <Card informational pad="md">
          <SectionHeader level={2} title={w("offTitle")} />
          <p className={s.muted}>{w("offBody")}</p>
        </Card>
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
    <Card container pad="md">
      <div className={s.row}>
        <Button variant="secondary" aria-pressed={on} onClick={flip}
          disabled={state.readOnly}>
          {on ? w("switchOff") : w("switchOn")}
        </Button>
      </div>
    </Card>
  );
}

function Packs() {
  const w = useW();
  const { state } = useDemo();
  return (
    <div className={s.page}>
      <StartForm />
      <SectionHeader level={2} title={w("packsTitle")} />
      {state.prePacks.length === 0 ? (
        <Card informational pad="md">
          <p className={s.muted}>{w("packsEmpty")}</p>
        </Card>
      ) : (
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
    <Card as="section" labelledBy="pre-start" pad="md" container>
      <SectionHeader level={2} id="pre-start" title={w("startTitle")} />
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
        <Button variant="primary" onClick={submit}
          disabled={state.readOnly}>{w("start")}</Button>
      </div>
      {err !== null && <p role="alert">{err}</p>}
      {link !== null && <LinkOnce token={link} />}
    </Card>
  );
}

/** The joiner's link, shown once. Only this component holds the token. */
function LinkOnce({ token }: { token: string }) {
  const w = useW();
  const base = globalThis.location?.href.split("#")[0] ?? "";
  const url = `${base}#/preboarding/join/${token}`;
  return (
    <Card variant="flat" container pad="md">
      <p>{w("linkShownOnce")}</p>
      <label className={s.field}>{w("linkLabel")}
        <input readOnly value={url} className={s.hit}
          onFocus={(e) => e.currentTarget.select()} />
      </label>
    </Card>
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
  const progressText = w("progress", { done: pr.done, of: pr.required });
  const figures = [
    { text: progressText,
      why: w("whyProgress", { of: pr.required }) },
    { text: w("signs", { done: pr.signsDone, of: pr.signsTotal }),
      why: w("whySigns", { of: pr.signsTotal }) },
    { text: `${w("personal")}: ${w(pack.personal !== null
      ? "personalDone" : "personalMissing")}`, why: w("whyDetails") },
    { text: w("reminded", { n: pack.reminders.length }),
      why: w("whyReminders") },
  ];
  const head = `pre-pack-${pack.id}`;
  return (
    <Card as="li" container pad="md" labelledBy={head}>
      <SectionHeader level={3} id={head} title={name} />
      <ProgressBar label={progressText} max={pr.required}
        value={pr.done} />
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
            <li key={k} className={s.doc}>
              <span>{kindWord(w, k)}: <StatusChip tone={DOC_TONE[d.state]}>
                {stateWord(w, d.state)}</StatusChip></span>
              {d.state === "uploaded" && (
                <>
                  <Button onClick={() => dispatch({ type: "pre-verify",
                    id: pack.id, kind: k, by, on })}>{w("verify")}</Button>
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
          <Button variant="quiet" disabled={state.readOnly}
            onClick={() => dispatch({ type: "pre-remind", id: pack.id,
              by, on, note: w("remindNote") })}>{w("remind")}</Button>
        )}
        {!pack.revoked && (
          <Button variant="quiet" disabled={state.readOnly}
            onClick={() => dispatch({ type: "pre-revoke", id: pack.id, by,
              on })}>{w("revoke")}</Button>
        )}
      </div>
      <p className={s.muted}>{w("dayOneNotYet")}</p>
    </Card>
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
      <Button onClick={go}>{w("reject")}</Button>
      {err && <span role="alert">{w("reasonNeeded")}</span>}
    </span>
  );
}
