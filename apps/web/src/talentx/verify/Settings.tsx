import { useState } from "react";
import { Button } from "../../ui/Button";
import { Empty, PageHead } from "../../ui/templates";
import tp from "../../ui/templates/templates.module.css";
import { PROVIDER_LABEL } from "./model";
import { eventsOf, undoable, useVerify } from "./view";
import { SETTINGS_CASE } from "./state";
import { Outside } from "../../shell/Outside";
import s from "./verify.module.css";

/** `#/talent-verify/settings`: check types, retention, provider. */
export function VerifySettings() {
  const v = useVerify();
  const { say, fold } = v;
  const [months, setMonths] = useState(String(
    fold.settings.retentionMonths));
  const [name, setName] = useState("");
  if (!v.rights.read) return <Outside />;
  const n = Number(months);
  const validMonths = Number.isInteger(n) && n >= 1 && n <= 120;
  const undo = undoable(v.state, SETTINGS_CASE, v.state.role);
  const log = eventsOf(v.state, SETTINGS_CASE);
  return (
    <div className={tp.page}>
      <PageHead title={say("set.title")} lede={say("set.lede")} />
      {!v.rights.edit && <p className={s.muted}>{say("set.readOnly")}</p>}
      <section className={s.block} aria-labelledby="vs-types">
        <h2 id="vs-types" className={s.h2}>{say("set.types")}</h2>
        <p className={s.muted}>{say("set.typesHelp")}</p>
        <ul className={s.list}>
          {fold.settings.types.map((t) => (
            <li key={t.id} className={s.row}>
              <span>{t.label[v.lang]}</span>
              <span className={s.actions}>
                <span className={s.muted}>{say(t.on ? "set.on"
                  : "set.off")}</span>
                {v.rights.edit && <Button variant="secondary"
                  onClick={() => v.act({ type: "verify-type-on", id: t.id,
                    on: !t.on, st: v.stamp() })}>
                  {say(t.on ? "set.turnOff" : "set.turnOn")}</Button>}
              </span>
            </li>
          ))}
        </ul>
        {v.rights.edit && (
          <form className={s.form} onSubmit={(e) => {
            e.preventDefault();
            if (name.trim().length < 2) return;
            v.act({ type: "verify-type-add", name, st: v.stamp() });
            setName("");
          }}>
            <label className={s.field}>{say("set.addName")}
              <input className={s.input} value={name}
                onChange={(e) => setName(e.target.value)} /></label>
            <div className={s.actions}>
              <Button type="submit" variant="secondary"
                disabled={name.trim().length < 2}>
                {say("set.add")}</Button>
            </div>
          </form>
        )}
      </section>
      <section className={s.block} aria-labelledby="vs-keep">
        <h2 id="vs-keep" className={s.h2}>{say("set.keep")}</h2>
        <p className={s.text}>{say("set.keepNow", {
          n: fold.settings.retentionMonths })}</p>
        <p className={s.muted}>{say("set.keepHelp")}</p>
        {v.rights.edit && (
          <form className={s.form} onSubmit={(e) => {
            e.preventDefault();
            if (!validMonths) return;
            v.act({ type: "verify-retention", months: n, st: v.stamp() });
          }}>
            <label className={s.field}>{say("set.months")}
              <input className={s.input} inputMode="numeric"
                value={months} onChange={(e) => setMonths(e.target.value)}
              /></label>
            <div className={s.actions}>
              <Button type="submit" variant="secondary"
                disabled={!validMonths ||
                  n === fold.settings.retentionMonths}>
                {say("set.save")}</Button>
            </div>
          </form>
        )}
      </section>
      <section className={s.block} aria-labelledby="vs-prov">
        <h2 id="vs-prov" className={s.h2}>{say("provider")}</h2>
        <p className={s.text}>{PROVIDER_LABEL}</p>
        <p className={s.muted}>{say("set.providerHelp")}</p>
      </section>
      <section className={s.block} aria-labelledby="vs-log">
        <h2 id="vs-log" className={s.h2}>{say("set.log")}</h2>
        {log.length === 0 ? <Empty compact title={say("set.logNone")} />
          : (
            <ul className={s.plain}>
              {log.map((e) => <li key={e.seq} className={s.text}>
                {say("hist.line", { date: v.day(e.on), name: v.who(e.by),
                  what: say(`h.${e.op.k}`) })}</li>)}
            </ul>
          )}
        {undo !== null && <div className={s.actions}>
          <Button variant="quiet" onClick={() => v.act({
            type: "verify-undo", caseId: SETTINGS_CASE, st: v.stamp() })}>
            {say("undo")}</Button></div>}
      </section>
    </div>
  );
}
