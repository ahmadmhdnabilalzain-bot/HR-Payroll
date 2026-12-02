import { useState } from "react";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import type { ViewProps } from "../kernel/ui";
import { seatOfSession } from "../payrun/flow/model";
import { meOf, stampNow } from "../payrun/flow/view";
import { Outside } from "../shell/Outside";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { DeclineReason } from "../ui/decline/DeclineReason";
import { Empty, PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import h from "../people/hiring/hiring.module.css";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import {
  isResidencyValue,
  NOTE_MAX,
  RESIDENCY_VALUES,
  type ResidencyValue,
} from "./model";
import type { ResidencyAction } from "./state";
import { useWords } from "./words";
import r from "./residency.module.css";

/** `#/residency`: the Data residency page (Setup, SEC-019). */
function Page() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const toast = useToast();
  const res = state.residency;
  const seat = seatOfSession(state);
  const me = meOf(data, state);
  const who = (id: string): string => data.employee(id).name[lang];
  const day = (iso: string): string => formatDate(iso.slice(0, 10), lang);
  const [value, setValue] = useState<ResidencyValue>(res.value);
  const [note, setNote] = useState(res.note);
  const staff = seat === "hr" || seat === "gm";
  const pending = res.pending;
  const unchanged = value === res.value && note.trim() === res.note;
  const send = (a: ResidencyAction, said: Parameters<typeof say>[0]) => {
    dispatch(a);
    toast.show(say(said));
  };
  const stamp = (): string => stampNow(data);
  const direct = !res.everSet || seat === "gm";
  const submit = (): void => {
    if (unchanged) return;
    if (direct) {
      send({ type: "res-set", value, note, by: me, on: stamp() },
        res.everSet ? "t.booked" : "t.set");
    } else {
      send({ type: "res-propose", value, note, by: me, on: stamp() },
        "t.proposed");
    }
  };
  return (
    <div className={tp.page}>
      <PageHead title={say("title")} lede={say("lede")} />
      <section className={h.group} aria-labelledby="rs-does">
        <h2 id="rs-does" className={h.section}>{say("does.title")}</h2>
        <p className={r.quiet}>{say("does.yes")}</p>
        <p className={r.quiet}>{say("does.no")}</p>
      </section>
      <section className={h.group} aria-labelledby="rs-now">
        <h2 id="rs-now" className={h.section}>{say("now.title")}</h2>
        <dl className={r.facts}>
          <dt>{say("now.value")}</dt>
          <dd>{say(`v.${res.value}`)}</dd>
          <dt>{say("now.note")}</dt>
          <dd>{res.note === "" ? say("now.none") : res.note}</dd>
          <dt>{say("now.by")}</dt>
          <dd>{res.setBy === null || res.setOn === null
            ? say("now.unset")
            : `${who(res.setBy)}, ${day(res.setOn)}`}</dd>
        </dl>
      </section>
      {pending !== null && (
        <section className={h.group} aria-labelledby="rs-pend">
          <h2 id="rs-pend" className={h.section}>{say("p.title")}</h2>
          <p className={r.quiet}>{say("p.text", { name: who(pending.by),
            value: say(`v.${pending.value}`), date: day(pending.on) })}
            {pending.note === "" ? "" : ` ${pending.note}`}</p>
          <div className={r.actions}>
            {seat === "gm" && (<>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => send({ type: "res-book", by: me,
                  on: stamp() }, "t.booked")}>{say("p.book")}</button>
              <DeclineControl label={say("p.decline")}
                title={say("p.declineTitle")} submitLabel={say("p.decline")}
                className={`${b.btn} ${b.quiet}`}
                onDecline={(reason) => send({ type: "res-decline", by: me,
                  on: stamp(), reason }, "t.declined")} />
            </>)}
            {seat === "hr" && (
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => send({ type: "res-withdraw", by: me,
                  on: stamp() }, "t.withdrawn")}>{say("p.withdraw")}
              </button>)}
            {seat !== "gm" && seat !== "hr" && (
              <span className={r.quiet}>{say("p.wait")}</span>)}
          </div>
        </section>
      )}
      <section className={h.group} aria-labelledby="rs-form">
        <h2 id="rs-form" className={h.section}>{say("form.title")}</h2>
        <label className={h.field}>
          <span>{say("form.value")}</span>
          <select value={value} disabled={!staff || pending !== null}
            onChange={(e) => {
              if (isResidencyValue(e.target.value)) {
                setValue(e.target.value);
              }
            }}>
            {RESIDENCY_VALUES.map((v) => (
              <option key={v} value={v}>{say(`v.${v}`)}</option>))}
          </select>
        </label>
        <label className={h.field}>
          <span>{say("form.note")}</span>
          <textarea rows={3} maxLength={NOTE_MAX} value={note}
            readOnly={!staff || pending !== null}
            onChange={(e) => setNote(e.target.value)} />
          <small>{say("form.noteHelp")}</small>
        </label>
        {staff && pending === null && (
          <div className={r.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={unchanged} onClick={submit}>
              {!res.everSet ? say("form.first")
                : direct ? say("form.book") : say("form.propose")}
            </button>
          </div>)}
        {staff && pending === null && unchanged && (
          <p className={r.quiet}>{say("form.same")}</p>)}
        {staff && pending === null && res.everSet && seat === "hr" && (
          <p className={r.quiet}>{say("form.hrNote")}</p>)}
        {staff && pending !== null && (
          <p className={r.quiet}>{say("form.blocked")}</p>)}
        {!staff && <p className={r.quiet}>{say("form.itRead")}</p>}
      </section>
      <section className={h.group} aria-labelledby="rs-host">
        <h2 id="rs-host" className={h.section}>{say("host.title")}</h2>
        <p className={r.quiet}>{say("host.demo")}</p>
        <p className={r.quiet}>{say("host.shapes")}</p>
        <p className={r.quiet}>{say("host.needs")}</p>
        <p className={r.quiet}>{say("host.none")}</p>
      </section>
      <section className={h.group} aria-labelledby="rs-hist">
        <h2 id="rs-hist" className={h.section}>{say("h.title")}</h2>
        {res.history.length === 0 ? (
          <Empty compact title={say("h.none")} />) : (
          <ol className={r.history} aria-label={say("h.title")}>
            {[...res.history].reverse().map((e) => (
              <li key={e.seq}>
                {say(`h.${e.kind === "set" ? "set" : e.kind}` as
                  "h.set", { name: who(e.by), value: say(`v.${e.value}`) })}
                {" "}{day(e.on)}
                {e.kind === "declined" && <DeclineReason
                  reason={e.reason ?? null} />}</li>))}
          </ol>)}
      </section>
    </div>
  );
}

export function ResidencyView(p: ViewProps) {
  const { state } = useDemo();
  if (p.rest[0] !== undefined) return <Outside missing />;
  const ok = state.role === "hr" || state.role === "gm" ||
    state.role === "it";
  return ok ? <Page /> : <Outside />;
}
