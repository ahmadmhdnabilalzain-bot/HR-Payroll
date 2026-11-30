import { useMemo, useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { areasFor, routeOf } from "../../nav/registry";
import { seatOf } from "../../nav/seats";
import { deskOn } from "../flags";
import b from "../../ui/button.module.css";
import { RowChevron, RowLink } from "../../ui/RowLink";
import { TREES } from "../data";
import { useDeskLite } from "../ctx";
import { Basis, Page } from "../ui";
import s from "../desk.module.css";
import { ask, type Place } from "./model";

const EXAMPLES = ["How many leave days do I have", "Where is my payslip",
  "I need a salary certificate", "Who is on leave next week",
  "Renew a visa"];

/** Where each section sits, in the words the bar uses. */
const WHERE: Record<string, string> = { people: "People", time: "Time",
  pay: "Pay", reports: "Reports", setup: "Setup", requests: "Requests",
  me: "Me", home: "Home" };

/**
 * `#/desk/concierge`: say what you want in a few words and the page
 * points to the screens that fit, from the screens your seat can open.
 * It answers nothing itself and changes nothing; when no screen fits it
 * says so. The same words work in the search box and the command
 * palette, which can also run an action.
 */
export function Concierge(_p: { rest: string[] }) {
  const c = useDeskLite();
  const { state } = useDemo();
  const [text, setText] = useState("");
  const places = useMemo((): Place[] => {
    const seat = seatOf(state);
    const nav = { data: c.d, state };
    const out: Place[] = areasFor(seat).map((a) => {
      const r = routeOf(a, nav);
      return { id: a.id, label: a.label.en, words: a.keywords ?? "",
        href: hrefOf(r.section, ...(r.rest ?? [])),
        where: WHERE[a.section] ?? a.section };
    });
    if (deskOn("desk-trees")) {
      out.push(...TREES.map((t): Place => ({ id: `tree.${t.id}`,
        label: t.title, words: t.lede,
        href: hrefOf("desk", "trees", t.id), where: "Questions" })));
    }
    return out;
  }, [c.d, state]);
  const hits = ask(text, places);
  return (
    <Page id="concierge" title="Where do I go?"
      state={{ word: text.trim() === "" ? "Ready" : hits.length === 0
        ? "No match" : `${String(hits.length)} found` }}
      lede="Say what you want to do, in a few words. The page points to
        the screens that fit.">
      <form className={s.form} onSubmit={(e) => e.preventDefault()}>
        <label className={s.field}>What do you want to do?
          <input className={s.input} type="search" value={text}
            maxLength={120} onChange={(e) => setText(e.target.value)} />
        </label>
        <div className={s.actions} aria-label="Examples">
          {EXAMPLES.map((x) => (
            <button key={x} type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setText(x)}>{x}</button>))}
        </div>
      </form>
      {text.trim() !== "" && hits.length === 0 && (
        <p className={s.warn} role="status">No screen fits those words.
          Try the main word of the job, such as leave, payslip, letter,
          visa or expense, or use the search box at the top.</p>)}
      {hits.length > 0 && (
        <ul className={s.list} aria-label="Places that fit">
          {hits.map((h) => (
            <li key={h.place.id}>
              <RowLink href={h.place.href} className={s.card}>
                <span className={s.cardTitle}>{h.place.label}</span>
                <span className={s.meta}>{h.place.where}. Matched on:{" "}
                  {h.matched.join(", ")}.</span>
                <RowChevron />
              </RowLink>
            </li>))}
        </ul>)}
      <Basis>Read from: the names and keywords of the screens your seat
        can open, and the company's own questions. It matches words and
        sends you on; it does not read your records or answer questions
        about them, and it keeps nothing you type.</Basis>
    </Page>
  );
}
