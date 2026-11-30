import { useState } from "react";
import { WHISTLE_CATEGORIES, WHISTLE_DEMO_NOTICE } from "./data";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Empty, PageHead } from "../../ui/templates";
import { canSeeCase, speakerOf } from "./access";
import { concernDoc } from "./docs";
import { css as s, dayText, ihref, Mark, NotAvailable, Notice, Strip }
  from "./parts";
import { useStore } from "./store";
import { useIntel, type Intel } from "./useIntel";
import { whistlePort, whistleStore, type Case, type Level, type Speaker }
  from "./whistle";

const WORD: Record<Speaker, string> = { reporter: "Reporter", hr: "HR",
  reviewer: "Independent reviewer", gm: "General manager",
  chair: "Chairman" };
const LEVEL: Record<Level, string> = { reviewer: "Reviewer",
  gm: "General manager", chair: "Chairman" };
const catWord = (id: string): string =>
  WHISTLE_CATEGORIES.find((c) => c.id === id)?.label ?? id;

/**
 * `#/intel/concerns[/<case>]`: the people who answer concerns. HR and
 * the independent reviewer (a seat set by the company) see every case;
 * the General manager sees a case once it is passed up. Responder
 * actions are written to the audit trail as a role doing a thing to "a
 * concern case": never the text, never anything about the reporter.
 */
export function ConcernsPage(p: { id?: string | undefined }) {
  const i = useIntel();
  const state = useStore(whistleStore);
  const grant = i.is.settings.reviewerGrant;
  if (!i.is.settings.flags.whistle || i.viewer.role === "it") {
    return <NotAvailable />;
  }
  const mine = state.cases.filter((c) => canSeeCase(i.viewer, c.level,
    grant));
  if (p.id !== undefined) {
    const c = mine.find((x) => x.id === p.id);
    return c === undefined ? <NotAvailable /> : <CasePage i={i} c={c} />;
  }
  if (speakerOf(i.viewer, grant) === null && mine.length === 0) {
    return <NotAvailable />;
  }
  const nNew = mine.filter((c) => c.status === "new").length;
  const nOpen = mine.filter((c) => c.status === "open").length;
  return (
    <section className={s.page} aria-labelledby="cn-h">
      <PageHead id="cn-h" title="Concerns"
        state={nNew > 0 ? { word: `${String(nNew)} new`, tone: "warning" }
          : nOpen > 0 ? { word: `${String(nOpen)} open` }
            : { word: "All closed", tone: "success" }}
        lede={"Raised by anyone through the concerns page. HR and the " +
          "independent reviewer answer here; the reporter is never shown."}
        back={{ label: "People", href: "#/s/people" }} />
      <p className={s.banner} role="note">{WHISTLE_DEMO_NOTICE}</p>
      <Strip items={[["Cases", mine.length],
        ["New", mine.filter((c) => c.status === "new").length],
        ["Open", mine.filter((c) => c.status === "open").length],
        ["Closed", mine.filter((c) => c.status === "closed").length]]} />
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="visually-hidden">Concern cases</caption>
          <thead><tr><th scope="col">Case</th><th scope="col">About</th>
            <th scope="col">Opened</th><th scope="col">Status</th>
            <th scope="col">With</th></tr></thead>
          <tbody>
            {mine.map((c) => (
              <tr key={c.id}>
                <td><a className={s.link} href={ihref("concerns", c.id)}>
                  {c.id}</a></td>
                <td>{catWord(c.category)}</td>
                <td>{dayText(c.createdOn)}</td>
                <td><Mark state={c.status === "closed" ? "done"
                  : c.status === "new" ? "warn" : "open"}>{c.status}</Mark>
                </td>
                <td>{LEVEL[c.level]}</td>
              </tr>))}
          </tbody>
        </table>
      </div>
      {mine.length === 0 && <Empty compact title="No cases"
        why="A case shows here once someone raises a concern." />}
      <Notice title="Where reporters go">They use the page
        {" "}<a className={s.link} href={ihref("report")}>Raise a concern
        </a>, outside this app. It asks nothing about them.</Notice>
    </section>
  );
}

const NEXT: Record<Level, Level | null> = { reviewer: "gm", gm: "chair",
  chair: null };

function CasePage(p: { i: Intel; c: Case }) {
  const { i, c } = p;
  const as = speakerOf(i.viewer, i.is.settings.reviewerGrant);
  const [text, setText] = useState("");
  const next = NEXT[c.level];
  const act = (code: string, phrase: string,
    run: () => Promise<boolean>): void => {
    void run().then(() => i.audit(`people.concern-${code}`,
      "A concern case", `The ${as === null ? "responder" : WORD[as]} ` +
      `${phrase} a concern case.`));
  };
  return (
    <section className={s.page} aria-labelledby="cs-h">
      <PageHead id="cs-h" title={`Case ${c.id}`}
        lede={`${catWord(c.category)}, opened ${dayText(c.createdOn)}. ` +
          `With the ${LEVEL[c.level].toLowerCase()}.`}
        back={{ label: "Concerns", href: ihref("concerns") }}
        actions={<DownloadDoc doc={() => concernDoc(c)}
          filename={`concern-${c.id}`} />} />
      <p className={s.banner} role="note">{WHISTLE_DEMO_NOTICE}</p>
      <ul className={s.thread} aria-label="The thread">
        {c.thread.map((m, n) => (
          <li key={n} className={`${s.msg} ${m.from === "reporter"
            ? s.msgYou : ""}`}>
            <span className={s.who}>{WORD[m.from]}, {dayText(m.on)}</span>
            <span>{m.text}</span>
          </li>))}
      </ul>
      {as !== null && c.status !== "closed" && (
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          if (text.trim() === "") return;
          act("replied", "replied on", () => whistlePort.respond(c.id,
            text.trim(), as, i.today));
          setText("");
        }}>
          <label className={s.field}>Your reply
            <textarea className={`${s.input} ${s.area}`} value={text}
              onChange={(e) => setText(e.target.value)} /></label>
          <div className={s.row}>
            <button type="submit" className={`${b.btn} ${b.primary}`}
              disabled={text.trim() === ""}>Reply</button>
            {next !== null && <button type="button"
              className={`${b.btn} ${b.secondary}`}
              onClick={() => act("passed-up", "passed up", () =>
                whistlePort.escalate(c.id, next, i.today, as))}>
              Pass to the {LEVEL[next].toLowerCase()}</button>}
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => act("closed", "closed", () =>
                whistlePort.close(c.id, i.today, as))}>Close the case</button>
          </div>
          <p className={s.muted}>If the report names someone on this
            path, pass it up to the next level.</p>
        </form>)}
    </section>
  );
}
