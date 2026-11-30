import { Suspense } from "react";
import { useDemo } from "../demo/state";
import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { Loading } from "../ui/templates";
import { AccessPage } from "./AccessPage";
import { AlertsPage } from "./AlertsPage";
import { AnalysisView } from "./AnalysisView";
import { ImportPage } from "./ImportPage";
import { PLATFORMS, type Platform } from "./model";
import { decodeParams } from "./params";
import { PrivacyPage } from "./PrivacyPage";
import { SavedPage } from "./SavedPage";
import { SchedPage } from "./SchedPage";
import { can } from "./seats";
import { ConnectPage } from "./ConnectPage";
import { PlatformPage } from "./PlatformPage";
import { SocialHub } from "./SocialHub";
import { SocialPage } from "./SocialPage";
import { WebsiteHub } from "./WebsiteHub";
import { WebsitePage } from "./WebsitePage";
import { useSay } from "./words";

/** `#/insights/...`: the dashboards, the analysis pages, saved views,
 * the source schedules, alert rules, the seat matrix and the privacy
 * page. Who may open what comes from the seat matrix (seats.ts): a seat
 * with no right to a page is outside (the route guard says it first). */
export function InsightsView(p: ViewProps) {
  const { state } = useDemo();
  const say = useSay();
  const [page, tab, params] = p.rest;
  const any = can(state, "website") || can(state, "social");
  const gm = state.role === "gm";
  const hr = state.role === "hr" || gm;
  const ok = page === "import" ? can(state, "import")
    : page === "alerts" ? can(state, "alerts")
    : page === "access" ? hr
    : page === "privacy" ? hr || any
    : page === "social" ? can(state, "social")
    : page === "analysis" || page === "saved" || page === "schedules"
      ? any : can(state, "website");
  if (!ok) return <Outside />;
  /** `social`: the module (no rest), a platform's page, the connect
   * step, the detailed report, or a saved view's params. */
  const social = (t?: string, x?: string) =>
    t === undefined ? <SocialHub />
      : t === "connect" ? <ConnectPage kind="social" platform={x ?? ""} />
      : (PLATFORMS as readonly string[]).includes(t)
        ? <PlatformPage platform={t as Platform} />
        : <SocialPage params={decodeParams(t === "detail" ? x : t)} />;
  const website = (t?: string, x?: string) =>
    t === undefined ? <WebsiteHub />
      : t === "connect" ? <ConnectPage kind="website" platform="website" />
      : <WebsitePage params={decodeParams(t === "detail" ? x : t)} />;
  return (
    <Suspense fallback={<Loading label={say("t.hub")} page />}>
      {page === "social" ? social(tab, params)
        : page === "import" ? <ImportPage />
        : page === "analysis" ? <AnalysisView tab={tab ?? "acquisition"}
          params={decodeParams(params)} />
        : page === "saved" ? <SavedPage />
        : page === "schedules" ? <SchedPage />
        : page === "alerts" ? <AlertsPage />
        : page === "access" ? <AccessPage />
        : page === "privacy" ? <PrivacyPage />
        : website(tab, params)}
    </Suspense>
  );
}
