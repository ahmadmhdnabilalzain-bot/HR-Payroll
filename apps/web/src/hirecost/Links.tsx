import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import s from "./hirecost.module.css";
import { useHc } from "./use";

/** Where the recruiting report points to the cost of hire pages. */
export function HireCostLinks() {
  const { say, staff } = useHc();
  if (!staff) return null;
  return (
    <Card as="section" labelledBy="hc-links" container>
      <SectionHeader level={3} id="hc-links" title={say("linksTitle")} />
      <p className={`${s.actions} ${s.line}`}>
        <a className={`${b.btn} ${b.quiet}`} href={hrefOf("hirecost")}>
          {say("navCost")}</a>
        <a className={`${b.btn} ${b.quiet}`}
          href={hrefOf("hirecost", "report")}>{say("navReport")}</a>
        <a className={`${b.btn} ${b.quiet}`}
          href={hrefOf("hirecost", "retention")}>{say("navRetention")}</a>
      </p>
    </Card>
  );
}
