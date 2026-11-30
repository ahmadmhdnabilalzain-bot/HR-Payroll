import { View } from "react-native";
import { useApp, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import { useLocale } from "../../i18n/LocaleContext";
import { space } from "../../theme/tokens";
import { Card, EmptyState, OfflineBanner, Screen, Text } from "../../ui";
import { LoadState } from "../LoadState";

/** Messages sent to the person, read only. */
export function MessagesScreen() {
  const { api, nav } = useApp();
  const personId = usePersonId();
  const { t, locale } = useLocale();
  const state = useCached(
    `messages:${personId}`, () => api.messages(personId));
  return (
    <Screen title={t("messages.title")} onBack={nav.pop}>
      <LoadState state={state} />
      {state.status !== "ready" ? null : (
        <>
          <OfflineBanner visible={state.offline} />
          {state.data.length === 0 ? (
            <EmptyState title={t("messages.empty")} />
          ) : state.data.map((m) => (
            <Card key={m.id}>
              <View style={{ gap: space.s1 }}>
                <Text variant="meta" tone="muted" bold>
                  {t("messages.from", { name: m.from[locale] })}
                </Text>
                <Text variant="body">{m.text[locale]}</Text>
                <Text variant="caption" tone="faint">{m.at}</Text>
              </View>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
