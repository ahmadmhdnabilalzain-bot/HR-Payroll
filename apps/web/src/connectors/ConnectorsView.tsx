import { useDemo } from "../demo/state";
import { Page } from "../ledger/bits";
import { Outside } from "../shell/Outside";
import { PageHead } from "../ui/templates";
import { DetailPage } from "./DetailPage";
import { infoOf } from "./model";
import { ListPage } from "./ListPage";
import { useSay } from "./words";

/** HR and the General manager, on a seat that may act or read; the IT
 * manager and everyone else are outside (the route guard says it
 * first). */
export const maySee = (s: { role: string }): boolean =>
  s.role === "hr" || s.role === "gm";

/** `#/setup/connectors` and `#/setup/connectors/<id>`. `rest` is the
 * path after "connectors". */
export function ConnectorsView(p: { rest: string[] }) {
  const { state } = useDemo();
  const say = useSay();
  if (!maySee(state)) return <Outside />;
  const [id] = p.rest;
  if (id === undefined) return <ListPage />;
  const info = infoOf(id);
  if (info === undefined) {
    return (
      <Page>
        <PageHead title={say("c.title")} lede={say("c.unknown")}
          back={{ label: say("d.back"), href: "#/setup/connectors" }} />
      </Page>);
  }
  return <DetailPage info={info} />;
}
