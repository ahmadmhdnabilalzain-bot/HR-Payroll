import { useApp, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import { statusKey } from "../../core/viewmodels";
import { useLocale } from "../../i18n/LocaleContext";
import {
  Badge, Card, EmptyState, OfflineBanner, Row, Screen,
} from "../../ui";
import { LoadState } from "../LoadState";

/** The person's own requests with their status in words. */
export function RequestsScreen() {
  const { api, nav } = useApp();
  const personId = usePersonId();
  const { t, locale } = useLocale();
  const state = useCached(
    `requests:${personId}`, () => api.myRequests(personId));
  return (
    <Screen title={t("requests.title")} onBack={nav.pop}>
      <LoadState state={state} />
      {state.status !== "ready" ? null : (
        <>
          <OfflineBanner visible={state.offline} />
          {state.data.length === 0 ? (
            <EmptyState title={t("requests.empty")} />
          ) : (
            <Card padded={false}>
              {state.data.map((r) => (
                <Row key={r.id} title={r.title[locale]}
                  detail={`${r.detail[locale]} · ${r.date}`}
                  trailing={<Badge text={t(statusKey(r.status))}
                    tone={r.status === "approved" ? "success"
                      : r.status === "rejected" ? "danger" : "warning"} />} />
              ))}
            </Card>
          )}
        </>
      )}
    </Screen>
  );
}
