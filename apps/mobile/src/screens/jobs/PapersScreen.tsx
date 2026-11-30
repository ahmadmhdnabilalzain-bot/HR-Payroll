import { useApp, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import { daysLeftText, statusKey } from "../../core/viewmodels";
import { useLocale } from "../../i18n/LocaleContext";
import {
  Badge, Card, EmptyState, OfflineBanner, Row, Screen,
} from "../../ui";
import { LoadState } from "../LoadState";

/** The person's papers and how long each has left. */
export function PapersScreen() {
  const { api, nav } = useApp();
  const personId = usePersonId();
  const { t, locale } = useLocale();
  const state = useCached(`papers:${personId}`, () => api.papers(personId));
  return (
    <Screen title={t("papers.title")} onBack={nav.pop}>
      <LoadState state={state} />
      {state.status !== "ready" ? null : (
        <>
          <OfflineBanner visible={state.offline} />
          {state.data.length === 0 ? (
            <EmptyState title={t("papers.empty")} />
          ) : (
            <Card padded={false}>
              {state.data.map((p) => {
                const left = daysLeftText(p.daysLeft);
                return (
                  <Row key={p.id} title={p.kind[locale]}
                    detail={[t("papers.number", { number: p.number }),
                      t("papers.expires", { date: p.expiresOn }),
                      t(left.key, left.params)].join(" · ")}
                    trailing={<Badge text={t(statusKey(p.state))}
                      tone={p.state === "valid" ? "success"
                        : p.state === "expiring" ? "warning" : "danger"} />} />
                );
              })}
            </Card>
          )}
        </>
      )}
    </Screen>
  );
}
