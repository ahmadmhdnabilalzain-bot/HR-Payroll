import { Page } from "../ledger/bits";
import { PageFoot, PageHead } from "../ui/templates";
import { ImportPanel } from "./ImportPanel";
import { Notice } from "./ListPage";
import { Logs } from "./Logs";
import { MappingPanel } from "./MappingPanel";
import type { ConnectorInfo } from "./model";
import { RunPanel } from "./RunPanel";
import { useSay } from "./words";
import l from "../ledger/ledger.module.css";

/** `#/setup/connectors/<id>`: the mapping, the demo run, the import
 * check and the two logs of one connector. */
export function DetailPage(p: { info: ConnectorInfo }) {
  const say = useSay();
  const { info } = p;
  return (
    <Page>
      <PageHead title={say("d.title", { name: info.name })}
        lede={say("d.layout", { layout: info.layout })}
        back={{ label: say("d.back"), href: "#/setup/connectors" }} />
      <section className={l.card}><Notice /></section>
      <MappingPanel info={info} />
      <RunPanel info={info} />
      <ImportPanel info={info} />
      <Logs info={info} />
      <PageFoot />
    </Page>
  );
}
