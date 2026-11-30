import { lazy, Suspense } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import type { ViewProps } from "../../views";
import { Hub } from "./Hub";
import { NotAvailable } from "./parts";

const Liability = lazy(() => import("./liability/Liability")
  .then((m) => ({ default: m.Liability })));
const Holdback = lazy(() => import("./holdback/Holdback")
  .then((m) => ({ default: m.Holdback })));
const Wps = lazy(() => import("./wps/Wps")
  .then((m) => ({ default: m.Wps })));
const Slider = lazy(() => import("./slider/Slider")
  .then((m) => ({ default: m.Slider })));
const Dependants = lazy(() => import("./dependants/Dependants")
  .then((m) => ({ default: m.Dependants })));
const Recurring = lazy(() => import("./recurring/Recurring")
  .then((m) => ({ default: m.Recurring })));
const Finding = lazy(() => import("./recurring/Recurring")
  .then((m) => ({ default: m.FindingPage })));
const Lattice = lazy(() => import("./lattice/Lattice")
  .then((m) => ({ default: m.LatticePage })));
const Travel = lazy(() => import("./travel/Travel")
  .then((m) => ({ default: m.Travel })));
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
 *   #/intel-pay/slider          compensation slider
 *   #/intel-pay/dependants      family visas, school and ticket balances
 *   #/intel-pay/recurring       recurring charges and findings
 *   #/intel-pay/finding/<id>    one finding, with its next steps
 *   #/intel-pay/lattice         next grades, skills, gratuity estimate
 *   #/intel-pay/travel          per diem and business trips
 *   #/intel-pay/settings        the settings this module adds
 */
export function IntelPayView(p: ViewProps) {
  const [page, id] = p.rest;
  const { t } = useLocale();
  return (
    <Suspense fallback={<p role="status">{t("swIntelPay.loading")}</p>}>
      {pageOf(page, id)}
    </Suspense>
  );
}

function pageOf(page: string | undefined, id: string | undefined) {
  switch (page) {
    case undefined: return <Hub />;
    case "liability": return <Liability />;
    case "holdback": return <Holdback />;
    case "wps": return <Wps />;
    case "slider": return <Slider />;
    case "dependants": return <Dependants />;
    case "recurring": return <Recurring />;
    case "finding": return <Finding id={id ?? ""} />;
    case "lattice": return <Lattice />;
    case "travel": return <Travel />;
    case "settings": return <Settings />;
    default: return <NotAvailable />;
  }
}
