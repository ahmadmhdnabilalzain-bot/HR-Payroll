import { useDemo } from "../../demo/state";
import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { RowChevron, RowLink } from "../../ui/RowLink";
import { isOffice, useDeskLite } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Page, Pill, Strip, useDo } from "../ui";
import s from "../desk.module.css";
import { confirmationsDoc } from "./doc";
import { countWords, IDEA, progressOf, type Progress } from "./model";

/**
 * `#/desk/safety`: short trainings the company wrote, one or two
 * minutes each. A person reads one and taps to confirm. HR and the
 * General manager see counts by department and who has not confirmed;
 * a line manager sees a team count only for a team of five or more.
 * English only: a translation needs a native review before it is used.
 */
export function Safety(p: { rest: string[] }) {
  const c = useDeskLite();
  const { state } = useDemo();
  const all = progressOf(c, state);
  const [id] = p.rest;
  const shown = id === undefined ? all
    : all.filter((x) => x.training.id === id);
  const counts = isOffice(c.viewer) || c.viewer.role === "manager";
  const mineDone = all.filter((x) => x.mine !== null).length;
  return (
    <Page id="safety" title="Short safety trainings"
      state={mineDone >= all.length ? { word: "All confirmed",
        tone: "success" } : { word: `${String(all.length - mineDone)} to read`,
        tone: "warning" }}
      lede="Short texts from the company, a minute or two each. Read one
        and tap to say you have."
      {...(id === undefined ? {} : { back: { label: "Short trainings",
        href: hrefOf("desk", "safety") } })}
      actions={isOffice(c.viewer) ? <DownloadDoc
        filename="safety-confirmations"
        doc={() => confirmationsDoc(all, c.asOf)} /> : undefined}>
      <Strip items={[["Trainings", all.length],
        ["You have confirmed", `${String(mineDone)} of ${String(all.length)}`]
      ]} />
      <ul className={s.list} aria-label="Trainings">
        {shown.map((x) => <Card key={x.training.id} x={x}
          counts={counts} whole={id !== undefined} />)}
      </ul>
      <Basis>The texts are the company's own words, in English only. A
        confirmation records that you read the text and tapped; it is not
        a test, a certificate or proof of understanding. HR and the
        General manager see counts and names; a line manager sees a count
        only for a team of five or more, and no names.</Basis>
    </Page>
  );
}

function Card(p: { x: Progress; counts: boolean; whole: boolean }) {
  const { x } = p;
  const c = useDeskLite();
  const act = useDo();
  const it = c.viewer.role === "it";
  const title = it ? x.training.title : (
    <a href={itemHref("desk", deskItemId("safety", x.training.id))}>
      {x.training.title}</a>);
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>{title}</h2>
        <Pill strong={x.mine !== null}>{x.mine === null ? "Not yet read"
          : `Confirmed ${formatDate(x.mine.on, "en")}`}</Pill>
      </div>
      <p className={s.meta}>{String(x.training.minutes)} minutes</p>
      <ol aria-label="The text">
        {x.training.points.map((t) => <li key={t}>{t}</li>)}
      </ol>
      {x.mine === null && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => act.log({ idea: IDEA, kind: "safety-confirm",
              ref: x.training.id }, "Confirmed. Thank you.")}>
            I have read this</button>
        </div>)}
      {p.counts && (
        <p className={s.meta}>Confirmed:{" "}
          {countWords(x.confirmed, x.total, x.masked)}</p>)}
      {p.whole && x.byDept.length > 0 && (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>Department</th><th>Confirmed</th></tr></thead>
            <tbody>
              {x.byDept.map((d) => (
                <tr key={d.department}><td>{d.department}</td>
                  <td>{countWords(d.confirmed, d.total, false)}</td>
                </tr>))}
            </tbody>
          </table>
        </div>)}
      {p.whole && x.missing.length > 0 && (
        <p className={s.meta}>Not yet confirmed: {x.missing.join(", ")}.
          </p>)}
      {!p.whole && !it && (
        <RowLink href={itemHref("desk", deskItemId("safety",
          x.training.id))} className={s.meta}>
          Open this training<RowChevron /></RowLink>)}
    </li>
  );
}
