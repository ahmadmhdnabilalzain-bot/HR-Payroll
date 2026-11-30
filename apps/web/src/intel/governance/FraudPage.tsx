import { FRAUD_NOTE, FRAUD_TIER_WORD } from "../../demo/data/governance";
import { useDemo } from "../../demo/state";
import { itemHref } from "../../item/href";
import { Empty, StatusPill } from "../../ui/templates";
import { gate, viewerOf } from "./access";
import { Block, GovPage, NotOpen, SceneNote, Strip, govHref } from "./bits";
import { findingRows, namedIn } from "./model";
import { findingItemId } from "./ids";
import s from "./gov.module.css";

/**
 * `#/intel/fraud`: payroll records that need a person's look, ranked,
 * each with its basis (spec 1). Wording is "needs checking". A finding
 * that names the viewer is not shown to them: someone else reviews it.
 */
export function FraudPage() {
  const { data, state } = useDemo();
  const v = viewerOf(data, state);
  const g = gate(v, "fraud");
  if (g !== "ok") return <NotOpen off={g === "off"} />;
  const rows = findingRows(data, state)
    .filter((r) => !namedIn(r.f, v.me));
  const open = rows.filter((r) => r.done === null);
  const name = (id: string): string => data.employee(id).name.en;
  return (
    <GovPage id="fraud-h" title="Payroll checks"
      state={open.length > 0 ? { word: `${String(open.length)} to check`,
        tone: "warning" } : { word: "All settled", tone: "success" }}
      lede="Records in this month's pay that need a person's look. Each
        line says what to check and why. Nothing here changes pay."
      back={{ label: "Governance", href: govHref() }}>
      <Strip items={[["Needs checking", open.length],
        ["Settled", rows.length - open.length]]} />
      <p className={s.note}>{FRAUD_NOTE}</p>
      <Block id="fraud-list" title="Ranked by what to check first">
        {rows.length === 0 ? <Empty compact title="Nothing needs checking"
          why="Records that need a look will be listed here." /> : (
          <ul className={s.list}>
            {rows.map(({ f, done }) => (
              <li key={f.id} className={s.card}>
                <div className={s.cardHead}>
                  <h3 className={s.cardTitle}>
                    <a href={itemHref("gov", findingItemId(f.id))}>
                      {f.title}</a>
                  </h3>
                  <span className={s.row}>
                    <span className={`${s.tag} ${f.tier === "first"
                      ? s.tagStrong : ""}`}>{FRAUD_TIER_WORD[f.tier]}</span>
                    <StatusPill tone={done === null ? "warn" : "done"}>
                      {done === null ? "Needs checking" : "Settled"}
                    </StatusPill>
                  </span>
                </div>
                <p className={s.muted}>{f.people.map(name).join(" and ")}
                  {" · "}{f.ref}</p>
                <ul className={s.basis}>
                  {f.basis.map((x) => <li key={x}>{x}</li>)}
                </ul>
              </li>
            ))}
          </ul>)}
      </Block>
      <SceneNote />
    </GovPage>
  );
}
