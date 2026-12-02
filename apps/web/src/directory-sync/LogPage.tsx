import { DIR_CONNECTOR_LABELS, type DirEvent } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import c from "./sync.module.css";
import { runRef } from "./model";
import { useDir, type DirUse } from "./useDir";

/** What a line says, and its figures, in the words of the catalogue. */
function describe(o: DirUse, e: DirEvent): { what: string; detail: string } {
  const { tk } = o;
  switch (e.kind) {
    case "setting": return { what: tk("directorySync.what.setting"),
      detail: DIR_CONNECTOR_LABELS[e.connector] };
    case "mapping": return { what: tk("directorySync.what.mapping"),
      detail: "" };
    case "prepare": return { what: tk("directorySync.what.prepare"),
      detail: `${runRef(e.seq)}: ${tk("directorySync.counts", {
        create: e.plan.counts.create, update: e.plan.counts.update,
        disable: e.plan.counts.disable,
        conflicts: e.plan.counts.conflicts,
        flags: e.plan.counts.flags })}` };
    case "signoff": return { what: tk("directorySync.what.signoff"),
      detail: runRef(e.run) };
    case "decline": return { what: tk("directorySync.what.decline"),
      detail: runRef(e.run) };
    case "apply": return { what: tk("directorySync.what.apply"),
      detail: `${runRef(e.run)}: ${tk("directorySync.msg.applied", {
        hr: e.result.hr, directory: e.result.directory,
        created: e.result.created, disabled: e.result.disabled })}` };
  }
}

/**
 * `#/directory-sync/log`: every line of the run log, newest first. It is
 * append-only: a line is never changed or removed, and a refused step
 * leaves no line. Who, their role, the demo time and the figures.
 */
export function LogPage() {
  const o = useDir();
  const { state, tk, name } = o;
  if (!o.see) return <Outside />;
  const rows = [...state.dirLog].reverse();
  return (
    <div className={c.page}>
      <PageHead title={tk("directorySync.logTitle")}
        lede={tk("directorySync.logLede")} />
      {!o.now.setting.on ? (
        <Card as="section" container>
          <p className={c.note}>{tk("directorySync.offLine")}</p>
          <div className={c.acts}>
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("directory-sync", "setup")}>
              {tk("directorySync.toSetup")}</a>
          </div>
        </Card>
      ) : (
        <Card as="section" informational
          ariaLabel={tk("directorySync.logTitle")}>
          {rows.length === 0 ? <Empty compact
            title={tk("directorySync.logNone")} /> : (
            <div className={c.scroll}>
              <table className={`${c.table} ${c.wide}`}
                data-testid="dir-log">
                <thead><tr>
                  <th scope="col">{tk("directorySync.colLine")}</th>
                  <th scope="col">{tk("directorySync.colWhen")}</th>
                  <th scope="col">{tk("directorySync.colWho")}</th>
                  <th scope="col">{tk("directorySync.colRole")}</th>
                  <th scope="col">{tk("directorySync.colWhat")}</th>
                  <th scope="col">{tk("directorySync.colDetail")}</th>
                </tr></thead>
                <tbody>{rows.map((e) => {
                  const d = describe(o, e);
                  return (
                    <tr key={e.seq}>
                      <td className={c.mono}>{e.seq}</td>
                      <td>{o.day(e.at)} {o.time(e.at)}</td>
                      <td>{name(e.by)}</td>
                      <td>{tk(`directorySync.role.${e.role}`)}</td>
                      <td>{d.what}</td>
                      <td>{d.detail}</td>
                    </tr>);
                })}</tbody>
              </table>
            </div>)}
        </Card>
      )}
      <PageFoot />
    </div>
  );
}
