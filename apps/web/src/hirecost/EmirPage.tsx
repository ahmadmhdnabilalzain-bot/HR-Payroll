import { reqViews } from "../recruiting/reqs";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { Guard, SubNav } from "./Bits";
import { EmirCard } from "./EmirCard";
import { useHc } from "./use";
import s from "./hirecost.module.css";

/** `#/hirecost/emirati`: every requisition's Emiratisation plan. */
export function EmirPage() {
  const { say, data, state } = useHc();
  const reqs = reqViews(data, state);
  return (
    <Guard>
      <div className={tp.page}>
        <PageHead title={say("emTitle")} lede={say("emLede")} />
        <SubNav here="emirati" />
        {reqs.length === 0 ? <p className={s.quiet}>{say("emNone")}</p>
          : reqs.map((r) => <EmirCard key={r.key} r={r} heading />)}
      </div>
    </Guard>
  );
}
