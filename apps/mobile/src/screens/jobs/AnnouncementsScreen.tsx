import { View } from "react-native";
import { useApp, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import { useLocale } from "../../i18n/LocaleContext";
import { space } from "../../theme/tokens";
import {
  Badge, Card, EmptyState, OfflineBanner, Screen, Text,
} from "../../ui";
import { LoadState } from "../LoadState";

/** Company news, pinned items marked. */
export function AnnouncementsScreen() {
  const { api, nav } = useApp();
  const personId = usePersonId();
  const { t, locale } = useLocale();
  const state = useCached(
    `announcements:${personId}`, () => api.announcements(personId));
  return (
    <Screen title={t("announcements.title")} onBack={nav.pop}>
      <LoadState state={state} />
      {state.status !== "ready" ? null : (
        <>
          <OfflineBanner visible={state.offline} />
          {state.data.length === 0 ? (
            <EmptyState title={t("announcements.empty")} />
          ) : state.data.map((a) => (
            <Card key={a.id}>
              <View style={{ gap: space.s2 }}>
                {a.pinned
                  ? <Badge text={t("announcements.pinned")} tone="ink" />
                  : null}
                <Text variant="headline">{a.title[locale]}</Text>
                <Text variant="body">{a.body[locale]}</Text>
                <Text variant="meta" tone="muted">
                  {t("announcements.posted", { date: a.postedOn })}
                </Text>
              </View>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
