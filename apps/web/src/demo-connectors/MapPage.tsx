import { Page } from "../ledger/bits";
import { PageFoot, PageHead } from "../ui/templates";
import type { Connector } from "./connector";
import { Notice } from "./ListPage";
import { useDc } from "./useDc";
import l from "../ledger/ledger.module.css";
import s from "./demo-connectors.module.css";

/**
 * `#/demo-connectors/<id>/map`: external field to our field. Read only
 * in the demo except that a row can be switched off; every change is
 * audited (audit.ts).
 */
export function MapPage(p: { connector: Connector }) {
  const dc = useDc();
  const { say } = dc;
  const c = p.connector;
  const name = dc.nameOf(c);
  return (
    <Page>
      <PageHead title={say("m.title")} lede={say("m.lede")}
        back={{ label: name, href: `#/demo-connectors/${c.id}` }} />
      <section className={l.card} aria-label={say("m.title")}>
        <Notice />
        {!dc.mayAct && <p className={l.note}>{say("m.readOnly")}</p>}
        <div className={s.scroll} role="region" tabIndex={0}
          aria-label={say("m.title")}>
          <table className={l.table}>
            <thead><tr>
              <th scope="col">{say("m.from")}</th>
              <th scope="col">{say("m.to")}</th>
              <th scope="col">{say("m.state")}</th>
            </tr></thead>
            <tbody>
              {c.mapping.map((r) => {
                const on = dc.rowIsOn(c.id, r.id);
                const from = dc.fieldOf(c, r, "from");
                const to = dc.fieldOf(c, r, "to");
                return (
                  <tr key={r.id} className={on ? undefined : s.off}>
                    <td>{from}</td>
                    <td>{to}</td>
                    <td>
                      <button type="button" role="switch"
                        className={s.switch} aria-checked={on}
                        disabled={!dc.mayAct}
                        aria-label={say("m.switch", { from, to,
                          state: say(on ? "m.on" : "m.off") })}
                        onClick={() => dc.act({ type: "dcn-map",
                          connector: c.id, row: r.id, enabled: !on,
                          by: dc.me, on: dc.today })}>
                        {say(on ? "m.on" : "m.off")}</button>
                    </td>
                  </tr>);
              })}
            </tbody>
          </table>
        </div>
        <p className={l.note}>{say("m.offNote")}</p>
      </section>
      <PageFoot />
    </Page>
  );
}
