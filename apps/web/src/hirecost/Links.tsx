import { hrefOf } from "../demo/route";
import h from "../recruiting/recruiting.module.css";
import { useHc } from "./use";

/** Where the recruiting report points to the cost of hire pages. */
export function HireCostLinks() {
  const { say, staff } = useHc();
  if (!staff) return null;
  return (
    <section className={h.group} aria-labelledby="hc-links">
      <h2 id="hc-links" className={h.h3}>{say("linksTitle")}</h2>
      <p className={h.row}>
        <a href={hrefOf("hirecost")}>{say("navCost")}</a>
        <a href={hrefOf("hirecost", "report")}>{say("navReport")}</a>
        <a href={hrefOf("hirecost", "retention")}>{say("navRetention")}</a>
      </p>
    </section>
  );
}
