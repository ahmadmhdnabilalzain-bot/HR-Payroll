import { View } from "react-native";
import { useApp, useNav, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import { daysLeftText, groupExpiries } from "../../core/viewmodels";
import { useLocale } from "../../i18n/LocaleContext";
import { space } from "../../theme/tokens";
import {
  Badge, Card, EmptyState, OfflineBanner, Row, Screen, Section,
} from "../../ui";
import { LoadState } from "../LoadState";

/** Expiries by bucket: expired, then within 30, 60 and 90 days. */
export function ExpiriesScreen() {
  const { api } = useApp();
  const nav = useNav();
  const personId = usePersonId();
  const { t, locale } = useLocale();
  const list = useCached(`expiries:${personId}`,
    () => api.expiries(personId));
  return (
    <Screen title={t("expiries.title")} onBack={nav.pop}>
      <LoadState state={list} />
      {list.status !== "ready" ? null : (
        <View style={{ gap: space.s4 }}>
          <OfflineBanner visible={list.offline} />
          {list.data.length === 0 ? (
            <EmptyState title={t("expiries.empty")} />
          ) : groupExpiries(list.data).map((g) => (
            <Section key={g.bucket} title={t(g.titleKey)}>
              <Card padded={false}>
                {g.rows.map((r) => {
                  const dl = daysLeftText(r.daysLeft);
                  const left = t(dl.key, dl.params);
                  return (
                    <Row key={r.id} title={r.who[locale]}
                      detail={`${r.kind[locale]}, ${r.expiresOn}`}
                      label={`${r.who[locale]}, ${r.kind[locale]}, ${left}`}
                      trailing={<Badge text={left}
                        tone={g.bucket === "expired" ? "danger"
                          : g.bucket === "30" ? "warning" : "neutral"} />} />
                  );
                })}
              </Card>
            </Section>
          ))}
        </View>
      )}
    </Screen>
  );
}
