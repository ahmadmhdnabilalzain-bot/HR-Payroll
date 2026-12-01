import { NotOn } from "../tenant/NotOn";
import { featureTitle, useB3Words } from "../b3/words";

/**
 * `#/candidate/<token>`. Placeholder until the candidate page lands: it
 * refuses every link, so no candidate data can show yet.
 */
export function CandidateLinkView() {
  const w = useB3Words();
  return <NotOn title={featureTitle("candidate", w)} />;
}
