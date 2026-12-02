import { useRef, useState, type PointerEvent as PE } from "react";
import { DELEGATE_OF, SIGN_ROLE_TEXT, type RouteSample, type SignRole }
  from "@payroll/demo-data";
import { ExplainLink } from "../../components/explain";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { useDemo } from "../../demo/state";
import { canAct, viewerOf } from "../../intel/governance/access";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit";
import { useToast } from "../../ui/Toast";
import { SAMPLES, ctxFor, parseKey, stepKey, trayOf } from "./board";
import { standInExplain } from "./explain";
import { checkDelegation, delegationOf, holderNow, type Check }
  from "./model";
import { PICK_START, pickStep, stepAt, type PickState } from "./pick";
import { useWords, type Say } from "./words";
import s from "./people.module.css";

/**
 * Drag-to-delegate (LEDGER 24n), inside who-signs authority. A person
 * from the tray is dropped on a step of a signing chain; the same thing
 * works from the keyboard (Enter on a person, Enter on a step, or the
 * "Delegate to" menu on each step) and by touch (tap, then tap). The
 * signing rules are checked first; a refusal says why. Each delegation
 * is audited with the old and the new holder and can be taken back.
 */
export function DelegateBoard() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const toast = useToast();
  const v = viewerOf(data, state);
  const may = canAct(v, "routing");
  const [pick, setPick] = useState<PickState>(PICK_START);
  const [over, setOver] = useState<string | null>(null);
  const [live, setLive] = useState("");
  const [refusal, setRefusal] = useState<string | null>(null);
  const drag = useRef<{ person: string; x: number; y: number;
    moved: boolean } | null>(null);
  const name = (id: string | null): string => id === null
    ? say("del.tableNone") : data.people.person(id)?.name.en ?? id;

  const attempt = (person: string, key: string): void => {
    const { id, role } = parseKey(key);
    const sample = SAMPLES.find((x) => x.id === id);
    if (sample === undefined || !may) return;
    const ctx = ctxFor(data, state, sample.aboutId);
    const cur = holderNow(state.uxPeople, sample, role, ctx);
    const res = checkDelegation(sample, role, person, ctx, cur);
    if (!res.ok) {
      const text = say("del.refused", { why: whyText(say, res, name) });
      setRefusal(text);
      setLive(text);
      return;
    }
    setRefusal(null);
    const seq = state.uxPeople.seq;
    dispatch({ type: "ux-delegate", stepId: id, role, to: person,
      from: cur, by: v.me, on: data.people.asOf });
    const said = say("del.done", { name: name(person),
      role: SIGN_ROLE_TEXT[role], title: sample.title, was: name(cur) });
    setLive(said);
    toast.show(said, () => {
      dispatch({ type: "ux-undelegate", seq });
      setLive(say("del.undone"));
    });
  };

  const run = (e: Parameters<typeof pickStep>[1]): void => {
    const out = pickStep(pick, e);
    setPick(out.state);
    if (e.kind === "pick" && out.state.picked !== null) {
      setLive(say("del.picked", { name: name(out.state.picked) }));
    }
    if (e.kind === "cancel") setLive(say("live.cancel"));
    if (out.ask !== null) attempt(out.ask.person, out.ask.step);
  };

  const down = (id: string) => (e: PE<HTMLButtonElement>): void => {
    if (!may || e.button > 0) return;
    drag.current = { person: id, x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PE<HTMLButtonElement>): void => {
    const d = drag.current;
    if (d === null) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) {
      d.moved = true;
      setLive(say("live.drag", { name: name(d.person) }));
    }
    if (d.moved) setOver(stepAt(document, e.clientX, e.clientY));
  };
  const up = (e: PE<HTMLButtonElement>): void => {
    const d = drag.current;
    drag.current = null;
    if (d === null || !d.moved) return;
    const key = stepAt(document, e.clientX, e.clientY);
    setOver(null);
    // A drag is not a click: the click that follows is ignored.
    (e.currentTarget as HTMLElement).dataset["dragged"] = "1";
    if (key !== null) attempt(d.person, key);
  };

  const tray = trayOf(data, state);
  return (
    <section className={s.section} aria-labelledby="ux-del-h"
      data-delegate-board="">
      <h2 id="ux-del-h" className={s.h2}>{say("del.title")}</h2>
      <p className={s.muted}>{say("del.lede")}</p>
      <p className={s.muted}>{say("del.how")}</p>
      <p className={s.live} role="status" aria-live="polite"
        data-live="">{live}</p>
      {!may && <p className={s.muted}>{say("del.noRights")}</p>}
      <div role="group" aria-label={say("del.people")}>
        <h3 className={s.cardTitle}>{say("del.people")}</h3>
        <p className={s.muted}>{say("del.peopleHelp")}</p>
        <ul className={s.tray}>
          {tray.map((id) => (
            <li key={id}>
              <button type="button" className={s.chip} disabled={!may}
                aria-pressed={pick.picked === id}
                aria-label={say("del.pick", { name: name(id) })}
                data-person={id}
                data-drag={drag.current?.person === id || undefined}
                onPointerDown={down(id)} onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={() => { drag.current = null;
                  setOver(null); }}
                onClick={(e) => {
                  if (e.currentTarget.dataset["dragged"] === "1") {
                    delete e.currentTarget.dataset["dragged"];
                    return;
                  }
                  run({ kind: "pick", person: id });
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") run({ kind: "cancel" });
                }}>
                {name(id)}</button>
            </li>))}
        </ul>
        {pick.picked !== null && (
          <div className={s.row}>
            <span>{say("del.picked", { name: name(pick.picked) })}</span>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => run({ kind: "cancel" })}>
              {say("del.cancel")}</button>
          </div>)}
      </div>
      {refusal !== null && (
        <p className={s.refusal} role="alert" data-refusal="">{refusal}</p>)}
      <ul className={s.cardList}>
        {SAMPLES.map((x) => (
          <ChainCard key={x.id} sample={x} may={may} picked={pick.picked}
            over={over} tray={tray} name={name} say={say} lang={lang}
            onDrop={(k) => run({ kind: "drop", step: k })}
            onMenu={(person, k) => attempt(person, k)} />))}
      </ul>
    </section>
  );
}

function whyText(say: Say, r: Extract<Check, { ok: false }>,
  name: (id: string | null) => string): string {
  return say(`why.${r.why}`, { role: SIGN_ROLE_TEXT[r.role],
    standIn: SIGN_ROLE_TEXT[r.standIn], holder: name(r.holder) });
}

function ChainCard(p: { sample: RouteSample; may: boolean;
  picked: string | null; over: string | null; tray: string[];
  name: (id: string | null) => string; say: Say; lang: "en" | "ar";
  onDrop: (key: string) => void;
  onMenu: (person: string, key: string) => void }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { sample, say, name } = p;
  const ctx = ctxFor(data, state, sample.aboutId);
  const [menu, setMenu] = useState<Record<string, string>>({});
  return (
    <li data-sample={sample.id}>
      <Card pad="none" container className={s.card}>
        <h3 className={s.cardTitle}>{sample.title}</h3>
        <ol className={s.steps}>
          {sample.chain.map((role, i) => {
            const key = stepKey(sample.id, role);
            const del = delegationOf(state.uxPeople, sample.id, role);
            const now = holderNow(state.uxPeople, sample, role, ctx);
            const standIn = ctx.holderOf(DELEGATE_OF[role]);
            const ex = standInExplain({ stepId: sample.id, title:
              sample.title, role, holder: standIn === null ? null
                : name(standIn), say });
            const chosen = menu[key] ?? "";
            return (
              <li key={key} className={s.step} data-drop-step={key}
                data-over={p.over === key || undefined}>
                <div className={s.stepHead}>
                  <strong>{say("del.step", { n: i + 1,
                    role: SIGN_ROLE_TEXT[role] })}</strong>
                  <span>{say("del.signs", { name: name(now) })}</span>
                </div>
                <p className={s.muted}>{standIn === null
                  ? say("del.tableNone") : say("del.table",
                    { name: name(standIn) })}{" "}
                <ExplainLink explanation={ex}>
                  {say("del.explain")}</ExplainLink></p>
                {del !== null && (
                  <div className={s.row} data-delegation={del.seq}>
                    <span>{say("del.by", { name: name(del.to),
                      by: name(del.by),
                      date: formatDate(del.on, p.lang) })}</span>
                    {p.may && <button type="button"
                      className={`${b.btn} ${b.quiet}`}
                      onClick={() => {
                        dispatch({ type: "ux-undelegate", seq: del.seq });
                        toast.show(say("del.undone"));
                      }}>{say("del.take")}</button>}
                  </div>)}
                {p.may && p.picked !== null && (
                  <button type="button" className={`${b.btn} ${b.secondary}`}
                    data-drop-button={key}
                    onClick={() => p.onDrop(key)}>
                    {say("del.dropHere", { name: name(p.picked) })}</button>)}
                {p.may && (
                  <div className={s.row}>
                    <label>
                      <span className={s.muted}>{say("del.menu")}</span>{" "}
                      <select className={s.select} value={chosen}
                        data-menu={key}
                        onChange={(e) => setMenu({ ...menu,
                          [key]: e.target.value })}>
                        <option value="">{say("del.menuChoose")}</option>
                        {p.tray.map((id) => (
                          <option key={id} value={id}>{name(id)}</option>))}
                      </select>
                    </label>
                    <button type="button" className={`${b.btn} ${b.secondary}`}
                      disabled={chosen === ""}
                      onClick={() => p.onMenu(chosen, key)}>
                      {say("del.menuGo")}</button>
                  </div>)}
            </li>
          );
        })}
        </ol>
      </Card>
    </li>
  );
}
