import { Suspense } from "react";
import { useDemo } from "../demo/state";
import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { Loading } from "../ui/templates";
import { maySee } from "./data";
import { ImportPage } from "./ImportPage";
import { SocialPage } from "./SocialPage";
import { WebsitePage } from "./WebsitePage";
import { useSay } from "./words";

/** `#/insights/...`: the two dashboards and the import page. The IT
 * manager and everyone else but HR and the General manager are outside
 * (the route guard says it first). */
export function InsightsView(p: ViewProps) {
  const { state } = useDemo();
  const say = useSay();
  if (!maySee(state)) return <Outside />;
  const [page] = p.rest;
  return (
    <Suspense fallback={<Loading label={say("t.hub")} page />}>
      {page === "social" ? <SocialPage />
        : page === "import" ? <ImportPage /> : <WebsitePage />}
    </Suspense>
  );
}
