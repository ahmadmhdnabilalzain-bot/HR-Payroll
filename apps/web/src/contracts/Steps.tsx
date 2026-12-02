import { useState } from "react";
import { buttonClass } from "../ui/Button";
import { Avatar, Card } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { Block, Chip } from "./Bits";
import { reasonOk } from "./plan";
import type { Contracts } from "./useContracts";
import { contractOf, nextStep, senderOf } from "./world";
import s from "./contracts.module.css";

/** Who may be named: only the seats that can act on a step. */
function eligible(c: Contracts): { id: string; name: string }[] {
  const p = c.data.people.personas();
  return [p.hrId, p.gmId].map((id) => ({ id, name: c.who(id) }));
}

function SendForm(p: { c: Contracts; id: string }) {
  const { c } = p;
  const { say } = c;
  const toast = useToast();
  const who = eligible(c);
  const [first, setFirst] = useState(who[0]!.id);
  const [signer, setSigner] = useState(who[1]!.id);
  const [useFirst, setUseFirst] = useState(true);
  const reviewers = useFirst ? [first] : [];
  const send = (): void => {
    c.act({ type: "con-send", id: p.id, reviewers, signatory: signer,
      by: c.me, on: c.today });
    toast.show(say("step.sentDone"));
  };
  return (
    <Block id="step-send" title={say("step.sendTitle")}>
      <p className={s.muted}>{say("step.sendBody")}</p>
      <label className={s.check}>
        <input type="checkbox" checked={useFirst} onChange={(e) =>
          setUseFirst(e.target.checked)} />{say("step.useReviewer")}</label>
      {useFirst && <label className={s.field}>{say("step.reviewer")}
        <select value={first} onChange={(e) => setFirst(e.target.value)}>
          {who.map((x) => <option key={x.id} value={x.id}>{x.name}
          </option>)}</select></label>}
      <label className={s.field}>{say("step.signatory")}
        <select value={signer} onChange={(e) => setSigner(e.target.value)}>
          {who.map((x) => <option key={x.id} value={x.id}>{x.name}
          </option>)}</select></label>
      <div className={s.actions}>
        <button type="button" className={buttonClass("primary")}
          onClick={send}>{say("step.send")}</button>
      </div>
    </Block>
  );
}

function Act(p: { c: Contracts; id: string }) {
  const { c } = p;
  const { say } = c;
  const toast = useToast();
  const [note, setNote] = useState("");
  const [why, setWhy] = useState("");
  return (
    <Block id="step-act" title={say("step.yourTurn")}>
      <label className={s.field}>{say("step.note")}
        <input value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <div className={s.actions}>
        <button type="button" className={buttonClass("primary")}
          onClick={() => { c.act({ type: "con-signoff", id: p.id, note,
            by: c.me, on: c.today }); toast.show(say("step.signedDone"));
          setNote(""); }}>{say("step.signOff")}</button>
      </div>
      <label className={s.field}>{say("step.declineReason")}
        <input value={why} onChange={(e) => setWhy(e.target.value)} />
      </label>
      <div className={s.actions}>
        <button type="button" className={buttonClass("secondary")}
          disabled={!reasonOk(why)}
          onClick={() => { c.act({ type: "con-decline", id: p.id,
            reason: why, by: c.me, on: c.today });
          toast.show(say("step.declinedDone")); setWhy(""); }}>
          {say("step.decline")}</button>
      </div>
    </Block>
  );
}

/** The internal sign-off record of one contract: steps in order, who and
 * when, and the buttons for whoever's turn it is. */
export function Steps(p: { c: Contracts; id: string }) {
  const { c } = p;
  const { say, st } = c;
  const k = contractOf(st, p.id)!;
  const i = nextStep(k);
  const mine = i >= 0 && c.canWork && k.steps[i]!.personId === c.me &&
    !(st.settings.separateSigner && senderOf(st, k.id) === c.me);
  const blocked = i >= 0 && c.canWork && k.steps[i]!.personId === c.me &&
    !mine;
  return (
    <>
      <p className={s.muted}>{say("step.intro")}</p>
      {k.steps.length === 0 && <p className={s.muted}>
        {say("step.none")}</p>}
      <Card pad="none">
      <ol className={s.list}>
        {k.steps.map((x, n) => (
          <li key={n} className={s.step} data-state={x.state}>
            <Avatar id={x.personId} name={c.who(x.personId)} size={32} />
            <div className={s.rowMain}>
            <strong>{say(x.role === "signatory" ? "step.roleFinal"
              : "step.roleReview", { n: n + 1 })}</strong>
            <span>{c.who(x.personId)}</span>
            {x.note !== "" && <span>{x.note}</span>}
            </div>
            <Chip state={x.state} label={x.state === "waiting"
              ? say(n === i ? "step.waitingNow" : "step.waitingLater")
              : say(x.state === "signed-off" ? "step.signedOn"
                : "step.declinedOn", { day: c.day(x.on) })} />
          </li>))}
      </ol>
      </Card>
      {k.stored === "declined" && c.canWork && <div className={s.actions}>
        <button type="button" className={buttonClass("primary")}
          onClick={() => c.act({ type: "con-reopen", id: k.id, by: c.me,
            on: c.today })}>{say("step.reopen")}</button></div>}
      {k.stored === "draft" && c.canWork && <SendForm c={c} id={k.id} />}
      {mine && <Act c={c} id={k.id} />}
      {blocked && <p className={s.note}>{say("step.separate")}</p>}
      {i >= 0 && !mine && !blocked && <p className={s.muted}>
        {say("step.notYours", { who: c.who(k.steps[i]!.personId) })}</p>}
    </>
  );
}
