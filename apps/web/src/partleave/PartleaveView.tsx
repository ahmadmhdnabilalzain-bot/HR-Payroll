import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { Guide, PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { Outside } from "../shell/Outside";
import type { ViewProps } from "../views";
import { PartForm } from "./Form";
import { Nav, tabsFor, type Tab } from "./Nav";
import { bookQueue, isOn, mayRaise, signOffQueue, visibleRequests }
  from "./model";
import { RequestRow } from "./RequestRow";
import { PartSettings } from "./Settings";
import { useWords } from "./words";
import s from "./partleave.module.css";

const LIST_TITLE = "pl-list-title";

/** The wall shown while part-day leave is switched off. */
function Wall(p: { canSet: boolean }) {
  const say = useWords();
  return (
    <div className={tp.page} data-testid="partleave-off">
      <PageHead title={say("off.title")} lede={say("off.body")} />
      {p.canSet && (
        <Card container pad="md">
          <a className={`${b.btn} ${b.secondary}`}
            href={hrefOf("partleave", "setup")}>{say("off.setup")}</a>
        </Card>)}
    </div>
  );
}

/** The rows, or the Guide when there are none. A title puts the rows
 * in a titled card (the person's own list, or everyone's). */
function Rows(p: { rows: ReturnType<typeof visibleRequests>;
  of: "list" | "so" | "bk"; title?: string }) {
  const say = useWords();
  const empty = p.rows.length === 0 ? (
    <Guide title={say(`g.${p.of}`)} why={say(`g.${p.of}Why`)}
      steps={[say("g.s1"), say("g.s2"), say("g.s3")]}
      way={{ label: say("page.title"), href: hrefOf("partleave") }} />
  ) : null;
  const list = p.rows.length === 0 ? null : (
    <ul className={s.rows}>
      {p.rows.map((r) => <RequestRow key={r.id} r={r} />)}
    </ul>);
  if (p.title !== undefined) {
    return (
      <Card as="section" container pad="md" labelledBy={LIST_TITLE}>
        <SectionHeader level={2} id={LIST_TITLE} title={p.title} />
        {empty ?? list}
      </Card>
    );
  }
  return empty ?? <Card container pad="md">{list}</Card>;
}

/** `#/partleave/<mine|signoff|book|setup>`. Setup always opens; the
 * rest show the wall while the feature is off. */
export function PartleaveView(p: ViewProps) {
  const say = useWords();
  const { data, state } = useDemo();
  const tab = (p.rest[0] ?? "mine") as Tab;
  if (state.role === "it") return <Outside />;
  if (tab === "setup") return <PartSettings />;
  const canSet = state.role === "hr" || state.role === "gm";
  if (!isOn(state)) return <Wall canSet={canSet} />;
  const here: Tab = tabsFor(state.role).includes(tab) ? tab : "mine";
  const title = here === "signoff" ? "so.title"
    : here === "book" ? "bk.title" : "page.title";
  return (
    <div className={tp.page} data-testid="partleave-page">
      <PageHead title={say(title)} lede={say(here === "signoff"
        ? "so.lede" : here === "book" ? "bk.lede" : "page.lede")} />
      <Nav here={here} />
      {here === "mine" && (<>
        {mayRaise(state) && <PartForm />}
        <Rows rows={visibleRequests(data, state)} of="list"
          title={say(state.role === "employee" ? "list.mine"
            : "list.all")} />
      </>)}
      {here === "signoff" && <Rows rows={signOffQueue(data, state)}
        of="so" />}
      {here === "book" && <Rows rows={bookQueue(data, state)}
        of="bk" />}
    </div>
  );
}
