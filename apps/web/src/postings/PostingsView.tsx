import { useDemo } from "../demo/state";
import { Outside } from "../shell/Outside";
import { maySee } from "./access";
import { PoolMatch } from "./PoolMatch";
import { Postings } from "./Postings";

/**
 * The staff screens of this module under `#/people/recruiting/`:
 * `postings` and `pool-match[/<requisition>]`. People.tsx hands them
 * here; any role but HR and the General manager is turned away.
 */
export function PostingsView(p: { screen: string; id?: string | undefined }) {
  const { state } = useDemo();
  if (!maySee(state.role)) return <Outside />;
  return p.screen === "postings" ? <Postings />
    : <PoolMatch reqKey={p.id} />;
}

export const isPostingsScreen = (screen: string | undefined): boolean =>
  screen === "postings" || screen === "pool-match";
