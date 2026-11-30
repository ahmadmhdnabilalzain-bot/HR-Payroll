import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useWords, type WordKey } from "./words";
import s from "./partleave.module.css";

export type Tab = "mine" | "signoff" | "book" | "setup";

const LABEL: Record<Tab, WordKey> = { mine: "page.title",
  signoff: "so.title", book: "bk.title", setup: "set.title" };

/** The tabs this seat may open. IT sees none of them. */
export function tabsFor(role: string): Tab[] {
  if (role === "it") return [];
  const out: Tab[] = ["mine"];
  if (role === "manager" || role === "hr" || role === "gm") {
    out.push("signoff");
  }
  if (role === "hr") out.push("book");
  if (role === "hr" || role === "gm") out.push("setup");
  return out;
}

export function Nav(p: { here: Tab }) {
  const say = useWords();
  const { state } = useDemo();
  return (
    <nav className={s.nav} aria-label={say("page.title")}>
      {tabsFor(state.role).map((t) => (
        <a key={t} href={hrefOf("partleave", t)}
          aria-current={t === p.here ? "page" : undefined}>
          {say(LABEL[t])}</a>))}
    </nav>
  );
}
