import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import { Empty, PageHeader } from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import type { CareKind } from "./model";
import { quietPeople } from "./model";
import { useWords } from "./words";
import s from "./people.module.css";

const KINDS: readonly CareKind[] = ["bereavement", "hospital",
  "redundancy"];

/**
 * `#/uxpeople`: empathetic mode. HR and the General Manager switch it on
 * or off for the company (on by default), record an event that holds
 * celebrations back for a while, and see who is held back and why, in
 * neutral words. The kind of event is not shown after it is recorded.
 */
export function CarePage() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const toast = useToast();
  const [who, setWho] = useState("");
  const [kind, setKind] = useState<CareKind>("bereavement");
  const may = !state.readOnly && (state.role === "hr" ||
    state.role === "gm");
  const me = state.meId ?? data.people.personas().hrId;
  const asOf = data.people.asOf;
  const u = state.uxPeople;
  const held = quietPeople(u, asOf);
  const name = (id: string): string => data.people.person(id)?.name[lang]
    ?? id;
  const people = data.people.people().filter((x) => x.leftOn === null);
  return (
    <section className={s.page} aria-label={say("c.title")}
      data-care-page="">
      <PageHeader title={say("c.title")}
        crumbs={[{ label: say("c.crumb"), href: hrefOf("people") }]}
        state={{ word: u.empathy ? say("c.on") : say("c.off"),
          tone: "neutral" }} />
      <p className={s.muted}>{say("c.lede")}</p>
      {!may ? <p className={s.muted}>{say("c.noRights")}</p> : (
        <>
          <Card as="section" labelledBy="care-setting-h">
            <SectionHeader id="care-setting-h" title={say("c.setting")} />
            <p className={s.muted}>{say("c.settingHelp")}</p>
            <div className={s.row}>
              <StatusChip tone={u.empathy ? "positive" : "neutral"}>
                {u.empathy ? say("c.on") : say("c.off")}</StatusChip>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                data-empathy-toggle=""
                onClick={() => {
                  dispatch({ type: "ux-empathy-set", on: !u.empathy,
                    by: me });
                  toast.show(say(u.empathy ? "c.toast.off"
                    : "c.toast.on"), () => dispatch({ type:
                    "ux-empathy-set", on: u.empathy, by: me }));
                }}>
                {say(u.empathy ? "c.turn.off" : "c.turn.on")}</button>
            </div>
          </Card>
          <Card as="section" labelledBy="care-record-h">
            <form className={s.section} data-care-form=""
              onSubmit={(e) => {
                e.preventDefault();
                if (who === "") return;
                const seq = u.seq;
                dispatch({ type: "ux-care-add", personId: who, kind, by: me,
                  on: asOf });
                setWho("");
                toast.show(say("c.toast.added"), () => dispatch({
                  type: "ux-care-undo", seq }));
              }}>
              <SectionHeader id="care-record-h" title={say("c.record")} />
              <p className={s.muted}>{say("c.recordHelp")}</p>
              <label className={s.row}>
                <span>{say("c.person")}</span>
                <select className={s.select} value={who}
                  onChange={(e) => setWho(e.target.value)}>
                  <option value="">{say("c.pick")}</option>
                  {people.map((x) => (
                    <option key={x.id} value={x.id}>{x.name[lang]}</option>))}
                </select>
              </label>
              <label className={s.row}>
                <span>{say("c.kind")}</span>
                <select className={s.select} value={kind}
                  onChange={(e) => setKind(e.target.value as CareKind)}>
                  {KINDS.map((k) => (
                    <option key={k} value={k}>{say(`c.k.${k}`)}</option>))}
                </select>
              </label>
              <div className={s.row}>
                <button type="submit" className={`${b.btn} ${b.primary}`}
                  disabled={who === ""}>{say("c.go")}</button>
              </div>
            </form>
          </Card>
          <Card as="section" labelledBy="care-hidden-h" container>
            <SectionHeader id="care-hidden-h" title={say("c.hidden")} />
            {!u.empathy && <p className={s.muted}>{say("c.offNote")}</p>}
            {held.length === 0 ? <Empty compact title={say("c.none")} />
              : (
                <ul className={s.rows} data-held="">
                  {held.map((h) => (
                    <li key={h.personId}>{say("c.row", {
                      name: name(h.personId),
                      date: formatDate(h.until, lang) })}</li>))}
                </ul>)}
            <ul className={s.rows}>
              {u.care.map((e) => (
                <li key={e.seq}>
                  <span>{name(e.personId)}: {formatDate(e.on, lang)}</span>
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => {
                      dispatch({ type: "ux-care-undo", seq: e.seq });
                      toast.show(say("c.toast.undone"));
                    }}>{say("c.remove")}</button>
                </li>))}
            </ul>
          </Card>
        </>)}
    </section>
  );
}
