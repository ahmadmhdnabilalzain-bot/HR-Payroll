import h from "../people/hiring/hiring.module.css";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { reqViews } from "../recruiting/reqs";
import { Guard, SubNav } from "./Bits";
import { EmirCard } from "./EmirCard";
import { useHc } from "./use";

/** `#/hirecost/emirati`: every requisition's Emiratisation plan. */
export function EmirPage() {
  const { say, data, state } = useHc();
  const reqs = reqViews(data, state);
  return (
    <Guard>
      <div className={tp.page}>
        <PageHead title={say("emTitle")} lede={say("emLede")} />
        <SubNav here="emirati" />
        {reqs.length === 0 ? <p className={h.quiet}>{say("emNone")}</p>
          : reqs.map((r) => <EmirCard key={r.key} r={r} heading />)}
      </div>
    </Guard>
  );
}
