import { useId, useState } from "react";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Page } from "../ledger/bits";
import { periodHref } from "../recon/model";
import b from "../ui/button.module.css";
import { Button } from "../ui/Button";
import { Drawer } from "../ui/Drawer";
import {
  Card,
  SectionHeader,
  StatTile,
  StatusChip,
} from "../ui/kit";
import {
  CalendarDays,
  CircleAlert,
  Inbox,
  ListChecks,
  ScrollText,
  type LucideIcon,
} from "../ui/kit/icons";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import {
  FEED_PERIOD,
  type BankFeedState,
  type FeedFigures,
  type FeedKey,
  type FeedPull,
} from "./model";
import { useFeed } from "./useFeed";
import { useSay, type Say, type WordKey } from "./words";
import pg from "./feed-page.module.css";

type Fig = "last" | "received" | "matched" | "dups" | "errors";
const FIGS: readonly Fig[] = ["last", "received", "matched", "dups",
  "errors"];
const figWord = (f: Fig): WordKey => `f.${f}` as WordKey;
const ICON: Record<Fig, LucideIcon> = { last: CalendarDays,
  received: Inbox, matched: ListChecks, dups: ScrollText,
  errors: CircleAlert };

/** A feed read written as one line, for the explain drawer. */
function readLine(say: Say, lang: "en" | "ar", p: FeedPull): string {
  const date = formatDate(p.on, lang);
  return p.error !== "" ? say("x.readFailed", { n: p.seq, date })
    : say("x.read", { n: p.seq, date, received: p.received,
      added: p.added, dups: p.duplicates });
}

/** The pulls that make a figure up, newest last. */
function behind(f: FeedFigures, fig: Fig): FeedPull[] {
  switch (fig) {
    case "last": return f.lastGood === null ? [] : [f.lastGood];
    case "errors": return f.pulls.filter((p) => p.error !== "");
    case "matched": return f.pulls.filter((p) => p.error === "");
    default: return f.pulls.filter((p) => p.error === "");
  }
}

function value(say: Say, lang: "en" | "ar", f: FeedFigures, fig: Fig,
  matched: number): string {
  switch (fig) {
    case "last": return f.lastGood === null ? say("state.never")
      : formatDate(f.lastGood.on, lang);
    case "received": return String(f.received);
    case "matched": return String(f.feed === "demo" ? matched : 0);
    case "dups": return String(f.duplicates);
    case "errors": return String(f.errors);
  }
}

function FeedCard(p: { f: FeedFigures; account: string;
  matched: number; canRead: boolean;
  onRead(): void; onExplain(fig: Fig): void }) {
  const say = useSay();
  const { lang } = useLocale();
  const titleId = useId();
  const demo = p.f.feed === "demo";
  const name = say(demo ? "demo.name" : "live.name");
  return (
    <Card as="section" labelledBy={titleId} pad="md" className={pg.feed}
      ariaLabel={name}>
      <SectionHeader id={titleId} title={name} action={
        <StatusChip tone={demo ? "info" : "neutral"}>
          {say(demo ? "state.demo" : "state.none")}</StatusChip>} />
      <p className={pg.badge} role="note">{demo
        ? say("demo.note", { account: p.account }) : say("live.note")}</p>
      <ul className={pg.tiles}>
        {FIGS.map((fig) => (
          <li key={fig}>
            <StatTile label={say(figWord(fig))} icon={ICON[fig]}
              value={value(say, lang, p.f, fig, p.matched)}
              sub={<Button variant="quiet"
                aria-label={`${say("f.explain")}: ${say(figWord(fig))}, ` +
                  name}
                onClick={() => p.onExplain(fig)}>
                {say("f.explain")}</Button>} />
          </li>))}
      </ul>
      {p.canRead && (
        <div className={pg.foot}>
          <button type="button"
            className={`${b.btn} ${b.primary} ${pg.act}`}
            onClick={p.onRead}>{say(demo ? "read" : "readLive")}</button>
        </div>)}
    </Card>
  );
}

function Log(p: { log: BankFeedState; recon: string; link: string;
  linkText: string }) {
  const { data } = useDemo();
  const say = useSay();
  const { lang } = useLocale();
  const titleId = useId();
  const rows = [...p.log.pulls].reverse();
  return (
    <div className={pg.full} data-static="">
      <Card as="section" labelledBy={titleId} pad="md"
        ariaLabel={say("log")}>
        <SectionHeader id={titleId} title={say("log")} />
        {rows.length === 0 ? <Empty compact title={say("log.none")} /> : (
          <div className={pg.scroll} role="region" tabIndex={0}
            aria-label={say("log")}>
            <table className={pg.table}>
              <thead><tr>
                {(["n", "when", "by", "feed", "received", "new",
                  "skipped", "result"] as const).map((k) => (
                  <th key={k} scope="col">
                    {say(`col.${k}` as WordKey)}</th>))}
              </tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.seq}>
                  <td>{r.seq}</td>
                  <td>{formatDate(r.on, lang)}</td>
                  <td>{data.employee(r.by).name[lang]}</td>
                  <td>{say(r.feed === "demo" ? "demo.name"
                    : "live.name")}</td>
                  <td>{r.received}</td><td>{r.added}</td>
                  <td>{r.duplicates}</td>
                  <td>{say(r.error === "" ? "res.ok" : "res.fail")}</td>
                </tr>))}
              </tbody>
            </table>
          </div>)}
        <div className={pg.foot}>
          <p className={pg.note}>{p.recon}</p>
          <a className={pg.link} href={p.link}>{p.linkText}</a>
        </div>
      </Card>
    </div>
  );
}

/** `#/ledger/feed`: which feeds are on, what they read, what they added. */
export function FeedPage() {
  const api = useFeed();
  const say = useSay();
  const { lang } = useLocale();
  const toast = useToast();
  const [open, setOpen] = useState<{ feed: FeedKey; fig: Fig } | null>(null);
  const of = (k: FeedKey): FeedFigures => k === "demo" ? api.demo : api.live;
  const read = (k: FeedKey): void => {
    if (k === "live") {
      void api.tryLive().then(() => toast.show(say("toast.fail")));
      return;
    }
    void api.readDemo().then((r) => toast.show(say("toast.read",
      { added: r.added, dups: r.duplicates })));
  };
  const shown = open === null ? null : of(open.feed);
  const name = open === null ? "" : say(open.feed === "demo"
    ? "demo.name" : "live.name");
  return (
    <Page>
      <PageHead title={say("title")} lede={say("lede")} />
      <div className={pg.grid}>
        {!api.canRead && <p className={`${pg.note} ${pg.full}`}>
          {say(api.locked ? "locked" : "only.hr")}</p>}
        <FeedCard f={api.demo} account={api.account}
          matched={api.matched} canRead={api.canRead}
          onRead={() => read("demo")}
          onExplain={(fig) => setOpen({ feed: "demo", fig })} />
        <FeedCard f={api.live} account={api.account} matched={0}
          canRead={api.canRead}
          onRead={() => read("live")}
          onExplain={(fig) => setOpen({ feed: "live", fig })} />
        <Log log={api.log} recon={say("recon.note")}
          link={periodHref(FEED_PERIOD)} linkText={say("open.recon")} />
      </div>
      <Drawer open={open !== null} onClose={() => setOpen(null)}
        title={open === null ? "" : say("x.title",
          { feed: name, figure: say(figWord(open.fig)) })}>
        {open !== null && shown !== null && (
          <>
            <p>{say(`x.${open.fig}` as WordKey)}</p>
            <p><strong>{say(figWord(open.fig))}:</strong>{" "}
              {value(say, lang, shown, open.fig,
                open.feed === "demo" ? api.matched : 0)}</p>
            <h3 className={pg.h3}>{say("x.reads")}</h3>
            {behind(shown, open.fig).length === 0
              ? <p className={pg.note}>{say("x.noReads")}</p>
              : <ul className={pg.reads}>{behind(shown, open.fig)
                .map((p) => (
                  <li key={p.seq}>{readLine(say, lang, p)}</li>))}</ul>}
          </>)}
      </Drawer>
      <PageFoot />
    </Page>
  );
}
