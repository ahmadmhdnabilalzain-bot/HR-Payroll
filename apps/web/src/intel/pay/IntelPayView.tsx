import { lazy, Suspense } from "react";
import type { ViewProps } from "../../views";
import { Hub } from "./Hub";
import { NotAvailable } from "./parts";

const Liability = lazy(() => import("./liability/Liability")
  .then((m) => ({ default: m.Liability })));
const Holdback = lazy(() => import("./holdback/Holdback")
  .then((m) => ({ default: m.Holdback })));
const Wps = lazy(() => import("./wps/Wps")
  .then((m) => ({ default: m.Wps })));
const Settings = lazy(() => import("./Settings")
  .then((m) => ({ default: m.Settings })));

/**
 * `#/intel-pay`: pay intelligence (docs/specs/2026-11-29-intel-pay.md).
 * The shell lets any role reach an unlisted `#/intel-pay/...` path, so
 * every page checks the role itself (access.ts).
 *
 *   #/intel-pay                 the hub
 *   #/intel-pay/liability       live liability ticker
 *   #/intel-pay/holdback        commission held until clients pay
 *   #/intel-pay/wps             file check before the bank
 *   #/intel-pay/settings        the settings this module adds
 */
export function IntelPayView(p: ViewProps) {
  const [page] = p.rest;
  return (
    <Suspense fallback={<p role="status">Loading</p>}>
      {pageOf(page)}
    </Suspense>
  );
}

function pageOf(page: string | undefined) {
  switch (page) {
    case undefined: return <Hub />;
    case "liability": return <Liability />;
    case "holdback": return <Holdback />;
    case "wps": return <Wps />;
    case "settings": return <Settings />;
    default: return <NotAvailable />;
  }
}
