import { useDemo } from "../demo/state";
import { Outside } from "../shell/Outside";
import { PageFoot } from "../ui/templates";
import type { ViewProps } from "../views";
import { DeviceForm } from "./DeviceForm";
import { ImportPunches } from "./Import";
import { MatchPunches } from "./Match";
import { mayOpen } from "./model";
import { Registry } from "./Registry";
import s from "./devices.module.css";

/**
 * `#/devices`: attendance devices.
 *
 *   #/devices                the registry
 *   #/devices/new            register a device
 *   #/devices/device/<code>  one device: edit, disable, its counts
 *   #/devices/import         import punches (lines, a file, Demo device)
 *   #/devices/match          punches to match, unmatched, decided
 *
 * HR and the IT manager act; the General manager reads; the manager and
 * the employee reach none of it.
 */
export function DevicesView(p: ViewProps) {
  const { state } = useDemo();
  const [page, code] = p.rest;
  if (!mayOpen(state.role)) {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <Outside />
        <PageFoot />
      </section>
    );
  }
  if (page === "new") return <DeviceForm key="new" code={null} />;
  if (page === "device" && code !== undefined) {
    return <DeviceForm key={code} code={code} />;
  }
  if (page === "import") return <ImportPunches />;
  if (page === "match") return <MatchPunches />;
  return <Registry />;
}
