import { fils } from "@payroll/engine";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { ExplainLink } from "../../components/explain";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import { Empty } from "../../ui/templates/Empty";
import { addDaysIso, useDeskLite } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Page, Pill, Strip, useDo } from "../ui";
import s from "../desk.module.css";
import { quotaDoc } from "./doc";
import { rowExplain, totalExplain } from "./explain";
import { QuotaForms } from "./QuotaForms";
import { headOf, IDEA, picture, type Picture, type Row } from "./model";
import { useWords, type Say } from "./words";

const pct = (cap: number, total: number): string => {
  const x = total === 0 ? 0 : Math.round((cap * 1000) / total);
  return `${String(Math.floor(x / 10))}.${String(x % 10)}%`;
};

/**
 * `#/desk/quota`: the company's sales target shared across the sales
 * team by capacity (working days after booked leave), as a proposal to
 * the sales head with its basis shown. A person marks it reviewed or
 * books a task; nothing here changes a target record, a commission or
 * any pay. The table shows allocation numbers and their basis only.
 */
export function Quota(_p: { rest: string[] }) {
  const c = useDeskLite();
  const { state } = useDemo();
  const say = useWords();
  const { lang } = useLocale();
  const pic = picture(c, state);
  const word = pic.status === "no-target" ? say("state.none")
    : pic.status === "no-capacity" || pic.status === "no-team"
      ? say("state.nocap") : pic.reviewed === "current"
        ? say("state.reviewed") : pic.reviewed === "changed"
          ? say("state.changed") : say("state.proposal");
  return (
    <Page id="quota" title={say("title")} lede={say("lede")}
      back={{ label: say("crumb"), href: hrefOf("home") }}
      state={{ word, tone: pic.reviewed === "current" ? "success"
        : pic.reviewed === "changed" ? "warning" : "neutral" }}
      {...(pic.status !== "proposal" ? {} : { actions: <DownloadDoc
        filename={say("doc.file")}
        doc={() => quotaDoc(pic, say, lang)} /> })}>
      <Top pic={pic} say={say} />
      <QuotaForms pic={pic} say={say} />
      {pic.status === "no-target" ? (
        <Empty compact title={say("empty.title")} why={say("empty.why")} />
      ) : pic.status === "no-team" ? (
        <Empty compact title={say("empty.team")}
          why={say("empty.teamWhy")} />
      ) : pic.status === "no-capacity" ? (
        <Empty compact title={say("empty.cap")} why={say("empty.capWhy")} />
      ) : <Proposal pic={pic} say={say} />}
      <Basis>{say("basis")}</Basis>
    </Page>
  );
}

function Top(p: { pic: Picture; say: Say }) {
  const { pic, say } = p;
  const r = pic.records;
  return (
    <>
      <Strip items={[
        [say("strip.target", { period: pic.period.key }),
          pic.target === null ? say("strip.notEntered")
            : <Money value={pic.target} size="md" />],
        [say("strip.capacity"), pic.totalCapacity],
        [say("strip.proposed"), pic.status !== "proposal" ? "–" : (
          <span>
            <Money value={fils(pic.rows.reduce((n, x) => n + x.share, 0n))}
              size="md" />{" "}
            <ExplainLink explanation={totalExplain(say, pic)}>
              {say("why")}</ExplainLink>
          </span>)],
        [say("strip.present"), pic.presentSum === null
          ? say("strip.notEntered") : <Money value={pic.presentSum}
            size="md" />],
        ...(r === null ? [] : [
          [say("strip.won"), <span key="w">{r.wonCount}{" "}
            <Money value={r.wonNet} size="sm" /></span>] as const,
          [say("strip.open"), <span key="o">{r.openCount}{" "}
            <Money value={r.openNet} size="sm" /></span>] as const])]} />
      <p className={s.muted}>{r === null ? say("records.off")
        : say("records", { won: r.wonCount, open: r.openCount,
          team: r.onTeam, other: r.elsewhere })}</p>
    </>
  );
}

function Proposal(p: { pic: Picture; say: Say }) {
  const { pic, say } = p;
  const c = useDeskLite();
  const act = useDo();
  const { lang } = useLocale();
  const task = { title: say("task.title", { period: pic.period.key }),
    assigneeId: headOf(c, pic) ?? personFor(c.d, "gm"),
    dueDate: addDaysIso(c.asOf, 7), note: say("task.note") };
  return (
    <section className={s.section}>
      <div className={s.tableWrap}>
        <table className={s.table} aria-label={say("table.label")}>
          <thead><tr><th>{say("table.person")}</th>
            <th>{say("table.work")}</th><th>{say("table.leave")}</th>
            <th>{say("table.capacity")}</th><th>{say("table.part")}</th>
            <th>{say("table.proposed")}</th><th>{say("table.present")}</th>
            <th>{say("table.diff")}</th><th>{say("why")}</th></tr></thead>
          <tbody>
            {pic.rows.map((r) => <Line key={r.id} r={r} pic={pic}
              say={say} />)}
          </tbody>
          <tfoot><tr><th>{say("table.total")}</th><td /><td />
            <td>{pic.totalCapacity}</td><td>100.0%</td>
            <td><Money value={pic.target!} size="sm" /></td>
            <td>{pic.presentSum === null ? say("table.entered")
              : <Money value={pic.presentSum} size="sm" />}</td>
            <td /><td /></tr></tfoot>
        </table>
      </div>
      <div className={s.actions}>
        {pic.reviewed === "current" ? <Pill strong>
          {say("act.reviewedOn", { date: formatDate(c.asOf, lang) })}
        </Pill> : (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => act.log({ idea: IDEA, kind: "quota-reviewed",
              ref: pic.period.key, data: { sig: pic.sig } },
            say("said.reviewed"))}>{say("act.review")}</button>)}
        {pic.taskId === null ? (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => act.book(task, { idea: IDEA, kind: "quota-task",
              ref: pic.period.key }, say("said.booked"))}>
            {say("act.book")}</button>
        ) : <Pill>{say("act.booked")}</Pill>}
        <a className={`${b.btn} ${b.secondary}`}
          href={itemHref("desk", deskItemId("quota", pic.period.key))}>
          {say("item.open")}</a>
      </div>
      {pic.reviewed === "changed" && (
        <p className={s.warn} role="status">{say("act.changedNote")}</p>)}
    </section>
  );
}

function Line(p: { r: Row; pic: Picture; say: Say }) {
  const { r, pic, say } = p;
  return (
    <tr>
      <td>{r.name}</td><td>{r.workDays}</td><td>{r.leaveDays}</td>
      <td>{r.capacity}</td><td>{pct(r.capacity, pic.totalCapacity)}</td>
      <td><Money value={r.share} size="sm" /></td>
      <td>{r.present === null ? say("table.entered")
        : <Money value={r.present} size="sm" />}</td>
      <td>{r.diff === null ? "–"
        : <Money value={fils(r.diff)} size="sm" signed />}</td>
      <td><ExplainLink explanation={rowExplain(say, pic, r)}>
        {say("why")}<span className="visually-hidden"> {r.name}</span>
      </ExplainLink></td>
    </tr>
  );
}
