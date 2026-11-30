import type { WpsState } from "@payroll/tenant";
import { count, text, type Explanation } from "../../components/explain";
import type { MessageKey, Vars } from "../../i18n/t";

type Say = (key: MessageKey, vars?: Vars) => string;

/** The route's own words, in the reader's language. */
export const routeWord = (say: Say, r: WpsState): string =>
  say(`wpsroute.${r}`);

/**
 * The explain drawer for the route: what it is, who chose it and what
 * it changes (whether a file is made). The count is the October file's
 * people, read from the demo data; no amount is shown. It makes no
 * statement about which route the law asks of the company.
 */
export function routeExplain(say: Say, route: WpsState, people: number):
  Explanation {
  const word = routeWord(say, route);
  return { id: "setup:wps-route", title: say("wpsroute.xTitle"),
    subject: say("wpsroute.xSubject"), summary: say("wpsroute.xSummary"),
    result: { label: say("wpsroute.xResult"), value: text(word) },
    inputs: [
      { label: say("wpsroute.xChosen"), value: text(word),
        from: say("wpsroute.xFrom") },
      { label: say("wpsroute.xPeople"), value: count(people,
        say("wpsroute.xPeopleN", { n: people })),
      from: say("wpsroute.xPeopleFrom") }],
    rules: [{ text: say("wpsroute.xRule"), status: "convention",
      statusLabel: null, citation: null }],
    steps: [
      { text: say("wpsroute.xStepNow", { route: word }) },
      { text: say("wpsroute.xStepFile", { file: say(route === "excluded"
        ? "wpsroute.xNo" : "wpsroute.xYes") }) }],
    notComputed: [say("wpsroute.xNot")],
    scope: say("wpsroute.xScope") };
}
