import { View } from "react-native";
import { useApp, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import { useLocale } from "../../i18n/LocaleContext";
import { space } from "../../theme/tokens";
import {
  Badge, Card, EmptyState, OfflineBanner, Screen, Text,
} from "../../ui";
import { LoadState } from "../LoadState";
import { OpenOnWeb } from "./OpenOnWeb";

/** The person's tasks; each opens its item page on the web. */
export function TasksScreen() {
  const { api, nav } = useApp();
  const personId = usePersonId();
  const { t, locale } = useLocale();
  const state = useCached(`tasks:${personId}`, () => api.tasks(personId));
  return (
    <Screen title={t("tasks.title")} onBack={nav.pop}>
      <LoadState state={state} />
      {state.status !== "ready" ? null : (
        <>
          <OfflineBanner visible={state.offline} />
          {state.data.length === 0 ? (
            <EmptyState title={t("tasks.empty")} />
          ) : state.data.map((k) => (
            <Card key={k.id}>
              <View style={{ gap: space.s2 }}>
                {k.overdue
                  ? <Badge text={t("tasks.overdue")} tone="danger" /> : null}
                <Text variant="headline">{k.title[locale]}</Text>
                <Text variant="body">{k.detail[locale]}</Text>
                {k.dueOn === null ? null : (
                  <Text variant="meta" tone="muted">
                    {t("tasks.due", { date: k.dueOn })}
                  </Text>
                )}
                <OpenOnWeb path={k.webPath} />
              </View>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
