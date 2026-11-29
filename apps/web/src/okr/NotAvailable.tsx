import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import { okrHref } from "./parts";
import s from "./okr.module.css";

/**
 * A page that does not exist, or that this person may not open. It
 * says the same thing for both, so a hand-typed link to someone's
 * personal objective tells a stranger nothing.
 */
export function NotAvailable() {
  return (
    <section className={s.page} aria-labelledby="okr-na">
      <PageHead id="okr-na" title="Not available"
        lede="It may have been removed, or it is not yours to open."
        back={{ label: "Home", href: hrefOf("home") }} />
      <p><a className={`${b.btn} ${b.secondary}`} href={okrHref()}>
        Go to the objectives</a></p>
    </section>
  );
}
