import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { accountOf } from "../../ledger/accounts";
import { useLedger } from "../../ledger/sources";
import { ctPeriodOf } from "../../taxreturns/model";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import {
  Card, SectionHeader, StatTile, StatusChip,
} from "../../ui/kit";
import { FileText, Receipt, TriangleAlert } from "../../ui/kit/icons";
import { Empty } from "../../ui/templates/Empty";
import { useDeskLite } from "../ctx";
import { Basis, Page, useDo } from "../ui";
import s from "./CtFlags.module.css";
import { ctFlagsDoc } from "./doc";
import { pctOf } from "./flags";
import { IDEA } from "./id";
import { linesOf, picture, toLookAt, type Row } from "./model";
import { NOT_APPLIED, NOT_FLAGGED, NOT_VERIFIED, RULES } from "./rules";
import { flagSteps, totalSteps, Why } from "./Why";
import { useWords, type Say } from "./words";

/**
 * `#/desk/ct-flags`: the ledger's expense lines that match a rule we
 * read in the corporate tax law (fines, entertainment, gifts), with the
 * portion to look at, the total by rule and the rules as we read them.
 * A flag is a question for the finance team: a person marks it reviewed
 * or books a task. Nothing is filed, posted or changed. Amounts follow
 * Hide amounts.
 */
export function CtFlags() {
  const say = useWords();
  const { lang } = useLocale();
  const { state } = useDemo();
  const api = useLedger();
  const c = useDeskLite();
  const period = ctPeriodOf(c.asOf);
  const pic = picture(linesOf(api.ledger.journals, period.start, c.asOf),
    state);
  const look = toLookAt(pic);
  const day = (iso: string): string => formatDate(iso, lang);
  return (
    <Page id="ct-flags" title={say("title")} lede={say("lede")}
      state={look.length === 0 ? { word: say("state.none"),
        tone: "success" } : { word: say("state.some",
        { n: look.length }), tone: "warning" }}
      actions={<DownloadDoc filename="corporate-tax-flags"
        doc={() => ctFlagsDoc(pic, c.asOf, lang)} />}>
      <div className={s.totals}>
        <StatTile flat icon={FileText} label={say("strip.read")}
          value={pic.read} />
        <StatTile flat icon={TriangleAlert} tone="attention"
          label={say("strip.flag")} value={pic.rows.length} />
        <StatTile flat icon={Receipt} label={say("strip.total")}
          value={<Money value={pic.total} size="md" />} />
      </div>
      <Card container pad="sm">
        <Why name={say("strip.total")} steps={totalSteps(say,
          pic.byRule, pic.flags, pic.total, lang)} />
      </Card>
      {pic.rows.length === 0 ? (
        <Empty title={say("empty.title")} why={say("empty.why")} />
      ) : (
        <>
          <ByRule pic={pic} say={say} lang={lang} />
          <SectionHeader title={say("list.title")} />
          <ul className={s.list} aria-label={say("list.title")}>
            {pic.rows.map((r) => (
              <FlagCard key={r.flag.line.id} r={r} say={say} lang={lang}
                day={day} />))}
          </ul>
        </>)}
      <Rules say={say} lang={lang} day={day} />
      <Basis>{say("basis")}</Basis>
    </Page>
  );
}

function ByRule(p: { pic: ReturnType<typeof picture>; say: Say;
  lang: "en" | "ar" }) {
  const { say, pic } = p;
  return (
    <Card container pad="none">
      <div className={s.tableWrap}>
        <table className={s.table} aria-label={say("by.title")}>
          <thead><tr><th>{say("by.rule")}</th><th>{say("by.lines")}</th>
            <th>{say("by.amount")}</th><th>{say("by.part")}</th><th /></tr>
          </thead>
          <tbody>
            {pic.byRule.map((t) => (
              <tr key={t.rule.id}>
                <td>{say(`rule.${t.rule.id}.title`)}</td><td>{t.lines}</td>
                <td><Money value={t.base} size="sm" /></td>
                <td><Money value={t.disallowed} size="sm" /></td>
                <td><Why name={say(`rule.${t.rule.id}.title`)}
                  steps={totalSteps(say, [t], pic.flags.filter((f) =>
                    f.rule.id === t.rule.id), t.disallowed, p.lang)} /></td>
              </tr>))}
            <tr>
              <th scope="row">{say("by.total")}</th>
              <td>{pic.rows.length}</td><td />
              <td><Money value={pic.total} size="sm" /></td><td />
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function FlagCard(p: { r: Row; say: Say; lang: "en" | "ar";
  day(iso: string): string }) {
  const { r, say } = p;
  const f = r.flag;
  const c = useDeskLite();
  const act = useDo();
  const acct = accountOf(f.line.account);
  const rule = say(`rule.${f.rule.id}.title`);
  const ref = { idea: IDEA, ref: f.line.id };
  return (
    <Card as="li" container className={s.block}>
      <SectionHeader title={rule} action={(
        <span className={s.chips}>
          <StatusChip tone={r.state === "look" ? "attention"
            : r.state === "reviewed" ? "positive" : "info"}>
            {r.state === "look" ? say("st.look")
              : r.state === "reviewed" ? say("st.reviewed")
                : say("st.booked")}</StatusChip>
          <StatusChip tone="neutral" quiet>
            {f.line.origin === "sample" ? say("list.sample")
              : say("list.ledger")}</StatusChip>
        </span>)} />
      <p className={s.meta}>{say("list.meta", { account: f.line.account,
        name: accountName(acct, p.lang), ref: f.line.ref,
        date: p.day(f.line.on) })}</p>
      <p>{say(`rule.${f.rule.id}.ask`)}</p>
      <p className={s.meta}>{say("list.amount")}{" "}
        <Money value={f.line.amount} size="sm" />. {say("list.part")}{" "}
        <Money value={f.disallowed} size="sm" />.</p>
      <div className={s.actions}>
        <Why name={`${rule} ${f.line.ref}`}
          steps={flagSteps(say, f, p.lang)} />
        {r.state === "look" && (
          <>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => act.log({ ...ref, kind: "ctflag-ok" },
                say("said.review"))}>{say("act.review")}</button>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => act.book({ title: say("task.title",
                { rule, ref: f.line.ref }), assigneeId: personFor(c.d,
                "hr"), dueDate: c.asOf, note: say("task.note", { rule,
                ref: f.line.ref, article: f.rule.article }) },
              { ...ref, kind: "ctflag-ask" }, say("said.book"))}>
              {say("act.book")}</button>
          </>)}
      </div>
    </Card>
  );
}

const accountName = (a: ReturnType<typeof accountOf>, l: "en" | "ar"): string =>
  a === undefined ? "" : l === "ar" ? a.nameAr : a.name;

function Rules(p: { say: Say; lang: "en" | "ar";
  day(iso: string): string }) {
  const { say } = p;
  return (
    <>
      <Card as="section" labelledBy="ct-rules" informational>
        <SectionHeader level={2} id="ct-rules" title={say("rules.title")} />
        <ul className={s.list}>
          {RULES.map((r) => (
            <Card as="li" key={r.id} variant="flat" informational
              className={s.block}>
              <SectionHeader level={3} title={<>
                {say(`rule.${r.id}.title`)},{" "}{r.article}</>} />
              <p>{r.effect.kind === "full" ? say("rules.does.full")
                : say("rules.does.share", { pct: pctOf(r) })}</p>
              <p className={s.meta}>{say("rules.on", {
                accounts: r.accounts.join(", ") })}</p>
              <p className={s.meta}>{say("rules.quote",
                { quote: r.quote })}</p>
              <p className={s.meta}>{say("rules.source", {
                source: r.source.name, host: r.source.host,
                date: p.day(r.source.readOn) })}</p>
            </Card>))}
        </ul>
      </Card>
      <Card informational>
        <SectionHeader level={2} title={say("other.title")} />
        <ul className={s.plain}>
          {NOT_APPLIED.map((x) => (
            <li key={x.id}>{say("other.none", { article: x.article,
              quote: x.quote, why: x.why })}</li>))}
          {NOT_FLAGGED.map((x) => (
            <li key={x.account}>{say("other.staff", { account: x.account,
              quote: x.quote, article: x.article, source: x.source.host })}
            </li>))}
        </ul>
      </Card>
      <Card informational>
        <SectionHeader level={2} title={say("nv.title")} />
        <ul className={s.plain}>
          {NOT_VERIFIED.map((x) => <li key={x}>{x}</li>)}
        </ul>
      </Card>
    </>
  );
}
