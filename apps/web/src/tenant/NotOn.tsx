import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";

/**
 * The page of a module the tenant has not switched on (spec 2.7 rule
 * 4): one screen, plain words, the way back. A route of a hidden module
 * lands here, never on a blank page.
 */
export function NotOn(p: { title: string }) {
  return (
    <div className={t.page}>
      <PageHead title={`${p.title} is not on for your company`}
        lede={"HR switches modules on in Setup. Nothing here has been " +
          "deleted."} />
      <p>
        <a className={`${b.btn} ${b.secondary}`} href={hrefOf("home")}>
          Go to Home</a>
      </p>
    </div>
  );
}
