import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import l from "../ledger/ledger.module.css";
import { useSay } from "./words";

const TABS = [["errors", undefined], ["uptime", "uptime"],
  ["rules", "rules"]] as const;

/** The three monitoring pages, side by side. */
export function Tabs(p: { here: "errors" | "uptime" | "rules" }) {
  const say = useSay();
  return (
    <nav className={l.acts} aria-label={say("e.title")}>
      {TABS.map(([id, rest]) => (
        <a key={id} href={rest === undefined ? hrefOf("monitor")
          : hrefOf("monitor", rest)} aria-current={p.here === id
          ? "page" : undefined}
        className={`${b.btn} ${p.here === id ? b.primary : b.secondary}`}>
          {say(`tab.${id}` as const)}</a>))}
    </nav>
  );
}
