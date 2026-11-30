import { useMemo, useState } from "react";
import { CrmTemplate, type CrmTemplateEdits } from "../api/contract";
import { Empty as Nothing } from "../ui/templates";
import { Amt, Page } from "./bits";
import { FieldsEditor } from "./SetupFields";
import { RulesEditor } from "./SetupRules";
import { StagesEditor } from "./SetupStages";
import { Btn, Problems } from "./setup-bits";
import { issueLines } from "./setup-util";
import { allTemplates } from "./templates";
import type { Crm } from "./useCrm";
import s from "./crm-setup.module.css";

/** The template in force, its pipeline columns and its sign-off route. */
function Preview(p: { crm: Crm }) {
  const { crm } = p;
  const { say, tpl } = crm;
  const tiers = tpl.quote.tiers;
  const role = (r: "sales_manager" | "gm") => say(`set.role.${r}`);
  return (
    <section className={s.panel} aria-labelledby="set-prev">
      <h2 className={s.h2} id="set-prev">{say("set.prev")}</h2>
      <h3 className={s.h3}>{say("set.prev.board")}</h3>
      <ol className={s.board}>
        {tpl.stages.map((st) => (
          <li key={st.id} className={s.col} data-kind={st.kind}>
            {say("set.prev.col", { label: crm.label(st.label),
              p: st.probability })}</li>))}
      </ol>
      <h3 className={s.h3}>{say("set.prev.route")}</h3>
      <ul className={s.list}>
        <li>{say("set.prev.first")}</li>
        {tiers.map((t) => (
          <li key={t.minTotal}>{say("set.prev.from")}{" "}
            <Amt n={t.minTotal} />: {role(t.role)}</li>))}
      </ul>
      <p className={s.muted}>{say("set.used", {
        lead: crm.word("lead"), opp: crm.word("opportunity"),
        quote: crm.word("quote"), renewal: crm.word("renewal") })}</p>
    </section>
  );
}

/** Opportunities whose stage the template in force does not have. */
function Orphans(p: { crm: Crm }) {
  const { crm } = p;
  const { say } = crm;
  const known = new Set(crm.tpl.stages.map((x) => x.id));
  const lost = crm.w.opps.filter((o) => !known.has(o.stage));
  return (
    <section className={s.panel} aria-labelledby="set-orph">
      <h2 className={s.h2} id="set-orph">{say("set.orphans")}</h2>
      {lost.length === 0 ? <Nothing compact title={say("set.orphansNone")} />
        : (
          <>
            <p className={s.muted}>{say("set.orphansBody")}</p>
            <ul className={s.list}>
              {lost.map((o) => (
                <li key={o.id}>
                  <a href={`#/crm/opportunities/${o.id}`}>
                    {say("set.orphanRow", { name: o.name, stage: o.stage })}
                  </a></li>))}
            </ul>
          </>)}
    </section>
  );
}

/** Choose a template: cards, and a plain consequence before switching. */
function Cards(p: { crm: Crm }) {
  const { crm } = p;
  const { say } = crm;
  const [pending, setPending] = useState<string | null>(null);
  const [done, setDone] = useState("");
  const all = allTemplates(crm.state.crm);
  const force = crm.state.crm.settings.templateId;
  const swap = all.find((t) => t.id === pending);
  return (
    <section className={s.stack} aria-labelledby="set-choose">
      <h2 className={s.h2} id="set-choose">{say("set.choose")}</h2>
      <ul className={s.cards}>
        {all.map((t) => {
          const name = crm.label(t.name);
          return (
            // The one in force has no action; others have a "Use" button.
            <li key={t.id} className={s.card}
              data-static={!crm.canManage || t.id === force ? "" : undefined}
              data-force={t.id === force ? "true" : "false"}>
              <h3 className={s.h3}>{name}</h3>
              {t.id !== force ? null
                : <span className={s.badge}>{say("set.inForce")}</span>}
              <p className={s.muted}>{crm.label(t.description)}</p>
              <p className={s.muted}>{say("set.stagesN",
                { n: t.stages.length })}</p>
              <p className={s.muted}>{say("set.offers", { list:
                t.offerTypes.map((o) => crm.label(o.label)).join(", ") })}
              </p>
              {!crm.canManage || t.id === force ? null : (
                <Btn aria={say("set.useFor", { name })}
                  onClick={() => { setDone(""); setPending(t.id); }}>
                  {say("set.use")}</Btn>)}
            </li>);
        })}
      </ul>
      {swap === undefined ? null : (
        <div className={s.confirm} role="group"
          aria-label={say("set.confirm", { name: crm.label(swap.name) })}>
          <p>{say("set.consequence")}</p>
          <div className={s.row}>
            <Btn primary onClick={() => {
              crm.act({ type: "crm-template-set", id: swap.id, by: crm.me,
                on: crm.today });
              setDone(say("set.switched", { name: crm.label(swap.name) }));
              setPending(null);
            }}>{say("set.confirm", { name: crm.label(swap.name) })}</Btn>
            <Btn onClick={() => setPending(null)}>{say("set.cancel")}</Btn>
          </div>
        </div>)}
      {done === "" ? null : <p className={s.ok} role="status">{done}</p>}
    </section>
  );
}

/** Add a template pasted as JSON: the proof a client type is data. */
function AddFromData(p: { crm: Crm }) {
  const { crm } = p;
  const { say } = crm;
  const [text, setText] = useState("");
  const [checked, setChecked] = useState<{ text: string; ok: CrmTemplate |
    null; lines: string[]; msg: string } | null>(null);
  const [done, setDone] = useState("");
  const taken = useMemo(() => new Set(allTemplates(crm.state.crm)
    .map((t) => t.id)), [crm.state.crm]);
  const check = (): void => {
    setDone("");
    let raw: unknown;
    try { raw = JSON.parse(text); } catch {
      setChecked({ text, ok: null, lines: [say("set.add.badJson")],
        msg: "" });
      return;
    }
    const r = CrmTemplate.safeParse(raw);
    if (!r.success) {
      setChecked({ text, ok: null, lines: issueLines(r.error, say),
        msg: "" });
    } else if (taken.has(r.data.id)) {
      setChecked({ text, ok: null,
        lines: [say("set.add.clash", { id: r.data.id })], msg: "" });
    } else {
      setChecked({ text, ok: r.data, lines: [], msg: say("set.add.valid",
        { n: r.data.stages.length, m: r.data.fields.length }) });
    }
  };
  const ready = checked !== null && checked.ok !== null
    && checked.text === text;
  const sample = (): void => {
    setChecked(null);
    setText(JSON.stringify({ ...crm.tpl, id: "my-template", version: 1,
      name: { en: "My template", ar: "قالبي" } }, null, 2));
  };
  return (
    <section className={s.panel} aria-labelledby="set-add">
      <h2 className={s.h2} id="set-add">{say("set.add")}</h2>
      <p className={s.muted}>{say("set.add.help")}</p>
      <label className={s.field}>{say("set.add.box")}
        <textarea className={s.input} value={text} dir="ltr" rows={10}
          spellCheck={false}
          onChange={(e) => { setText(e.target.value); setDone(""); }} />
      </label>
      {checked === null ? null : <Problems title={say("set.problems")}
        lines={checked.lines} />}
      {!ready ? null : <p className={s.ok} role="status">
        {checked.msg}</p>}
      {done === "" ? null : <p className={s.ok} role="status">{done}</p>}
      <div className={s.row}>
        <Btn onClick={sample}>{say("set.add.sample")}</Btn>
        <Btn onClick={check} disabled={text.trim() === ""}>
          {say("set.add.check")}</Btn>
        <Btn primary disabled={!ready} onClick={() => {
          if (checked?.ok == null) return;
          crm.act({ type: "crm-template-add", template: checked.ok,
            by: crm.me, on: crm.today });
          setDone(say("set.add.done", { name: crm.label(checked.ok.name) }));
          setChecked(null);
          setText("");
        }}>{say("set.add.go")}</Btn>
      </div>
    </section>
  );
}

/** Setup page "CRM templates": choose, edit stages, fields and rules. */
export function TemplatesPage(p: { crm: Crm }) {
  const { crm } = p;
  const { say } = crm;
  const [saved, setSaved] = useState("");
  const edits = crm.state.crm.settings.edits;
  const save = (e: CrmTemplateEdits | null): void => {
    crm.act({ type: "crm-template-edit", edits: e, by: crm.me,
      on: crm.today });
    setSaved(say(e === null ? "set.resetDone" : "set.saved"));
  };
  const fresh = JSON.stringify(crm.tpl);
  return (
    <Page title={say("set.title")}>
      <div className={s.stack}>
        <p className={s.muted}>{say("set.intro")}</p>
        {crm.canManage ? null
          : <p className={s.honest}>{say("set.readonly")}</p>}
        <Cards crm={crm} />
        <Orphans crm={crm} />
        {!crm.canManage ? null : (
          <>
            {edits === null ? null : (
              <div className={s.confirm}>
                <p>{say("set.edited")}</p>
                <div className={s.row}>
                  <Btn onClick={() => save(null)}>{say("set.reset")}</Btn>
                </div>
              </div>)}
            {saved === "" ? null
              : <p className={s.ok} role="status">{saved}</p>}
            <StagesEditor key={`s${fresh}`} crm={crm} edits={edits}
              save={save} />
            <FieldsEditor key={`f${fresh}`} crm={crm} edits={edits}
              save={save} />
            <RulesEditor key={`r${fresh}`} crm={crm} edits={edits}
              save={save} />
            <AddFromData crm={crm} />
          </>)}
        <Preview crm={crm} />
        <p className={s.honest}>{say("set.honest")}</p>
      </div>
    </Page>
  );
}
