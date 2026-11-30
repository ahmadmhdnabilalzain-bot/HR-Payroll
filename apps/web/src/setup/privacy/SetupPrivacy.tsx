import { Suspense } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import type { ViewProps } from "../../views";
import { Register } from "./Register";
import { Removal } from "./Removal";
import { RequestRecord, Requests } from "./Requests";
import { Run } from "./Run";
import { Settings } from "./Settings";
import { Loading } from "../../ui/templates";

/** `#/setup/privacy/<page>`: privacy and retention (S26, WP23). */
export function SetupPrivacy(p: ViewProps) {
  const [, page = "", id] = p.rest;
  const { t } = useLocale();
  return (
    <Suspense fallback={<Loading label={t("swSetup.privLoading")}
      page={false} />}>
      {page === "register" ? <Register />
        : page === "requests" ? (id === undefined ? <Requests />
          : <RequestRecord id={id} />)
          : page === "run" ? <Run />
            : page === "removal" ? <Removal /> : <Settings />}
    </Suspense>
  );
}
