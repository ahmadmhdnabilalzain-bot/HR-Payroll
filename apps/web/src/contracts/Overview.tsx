import { Explainable, type Explanation } from "../components/explain";
import { hrefOf } from "../demo/route";
import { Empty } from "../ui/templates";
import { LinkItem } from "../ui/RowLink";
import { Page, Rules, SignNote, Tabs } from "./Bits";
import { countExplain } from "./explain";
import type { Contract, Obligation } from "./model";
import type { Contracts } from "./useContracts";
import type { WordKey } from "./words";
import { renewalCalendar } from "./world";
import s from "./contracts.module.css";

interface Tile { key: string; label: string; n: number; rest: string[];
  note: string; ex: Explanation }

const line = (c: Contracts, k: Contract): string =>
  `${k.ref} ${c.title(k)}: ${c.day(k.endOn)}`;
const monthName = (c: Contracts, key: string): string =>
  `${c.say(`mon.${key.slice(5)}` as WordKey)} ${key.slice(0, 4)}`;
const obLine = (c: Contracts, o: Obligation): string =>
  `${o.title} (${c.day(o.dueOn)})`;

/** `#/contracts`: the expiry and renewal dashboard. Each tile is a count
 * with its working behind it and a link to the list it counts. */
export function Overview(p: { c: Contracts }) {
  const { c } = p;
  const { say, counts: k, st } = c;
  const lead = st.settings.expiryLeadDays;
  const inputs = [{ label: say("x.today"), value: c.day(c.today) },
    { label: say("x.lead"), value: say("x.days", { n: lead }) }];
  const make = (key: string, label: WordKey, items: string[],
    rules: WordKey[], rest: string[], note: WordKey): Tile => ({ key,
    label: say(label), n: items.length, rest, note: say(note),
    ex: countExplain({ say, id: `contracts-${key}`, title: say(label),
      subject: say("x.subject"), summary: say(note), items, rules,
      inputs }) });
  const rowsOf = (l: Contract[]): string[] => l.map((x) => line(c, x));
  const tiles: Tile[] = [
    make("d30", "ov.d30", rowsOf(k.d30), ["x.r.end", "x.r.status"],
      ["register", "expiring-30"], "ov.d30Note"),
    make("d60", "ov.d60", rowsOf(k.d60), ["x.r.end", "x.r.status"],
      ["register", "expiring-60"], "ov.d60Note"),
    make("d90", "ov.d90", rowsOf(k.d90), ["x.r.end", "x.r.status"],
      ["register", "expiring-90"], "ov.d90Note"),
    make("expired", "ov.expired", rowsOf(k.expired), ["x.r.expired",
      "x.r.status"], ["register", "expired"], "ov.expiredNote"),
    make("awaiting", "ov.awaiting", k.awaiting.map((x) =>
      `${x.ref} ${c.title(x)}`), ["x.r.awaiting"],
    ["register", "awaiting"], "ov.awaitingNote"),
    make("overdue", "ov.overdue", k.overdue.map((o) => obLine(c, o)),
      ["x.r.overdue"], ["obligations", "overdue"], "ov.overdueNote"),
  ];
  const months = renewalCalendar(c.list, c.today, lead);
  return (
    <Page title={say("ov.title")}>
      <Tabs at="" c={c} />
      <p className={s.muted}>{say("ov.intro")}</p>
      <Rules say={say} ex={countExplain({ say, id: "contracts-page",
        title: say("ov.title"), subject: say("x.subject"),
        summary: say("ov.pageSummary"), items: tiles.map((t) =>
          `${t.label}: ${t.n}`), rules: ["x.r.status", "x.r.see",
          "x.r.nopost"], inputs })} />
      <ul className={s.tiles}>
        {tiles.map((t) => (
          <li key={t.key} className={s.tile}>
            <a href={hrefOf("contracts", ...t.rest)}>{t.label}</a>
            <Explainable explanation={t.ex}>
              <span className={s.tileNum}>{c.num(t.n)}</span>
            </Explainable>
            <span className={s.muted}>{t.note}</span>
          </li>))}
      </ul>
      <h2 className={s.h2}>{say("ov.calendar")}</h2>
      <p className={s.muted}>{say("ov.calendarNote")}</p>
      {months.length === 0 && <Empty compact
        title={say("ov.calendarNone")} />}
      {months.map((m) => (
        <section key={m.month} className={s.month}
          aria-label={monthName(c, m.month)}>
          <h3 className={s.h2}>{monthName(c, m.month)}</h3>
          <ul className={s.rows}>
            {m.items.map((x) => {
              const href = hrefOf("contracts", "contract", x.id);
              return (
                <LinkItem key={x.id} href={href} className={s.row}>
                  <div className={s.rowMain}>
                    <a href={href}><strong>{x.ref}</strong> {c.title(x)}</a>
                    <span className={s.muted}>{say("ov.endsOn",
                      { day: c.day(x.endOn), who: c.who(x.ownerId) })}</span>
                  </div>
                  <span className={s.status} data-state={c.status(x)}>
                    {say(`st.${c.status(x)}` as WordKey)}</span>
                </LinkItem>);
            })}
          </ul>
        </section>))}
      <h2 className={s.h2}>{say("ov.steps")}</h2>
      <ol className={s.checks}>
        {(["ov.s1", "ov.s2", "ov.s3", "ov.s4"] as const).map((x) =>
          <li key={x}>{say(x)}</li>)}
      </ol>
      <SignNote say={say} />
      <p className={s.honest}>{say("ov.honest")}</p>
    </Page>
  );
}
