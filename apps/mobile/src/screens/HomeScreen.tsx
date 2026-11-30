import { View } from "react-native";
import { useApp, usePersonId } from "../app/AppContext";
import { useCached } from "../app/useCached";
import { useLocale } from "../i18n/LocaleContext";
import { space } from "../theme/tokens";
import {
  Button, EmptyState, JobGrid, OfflineBanner, Screen, Section, Text,
} from "../ui";
import { LoadState } from "./LoadState";

/** The person's own jobs, from the cache-backed api.home(). */
export function HomeScreen() {
  const { api, nav } = useApp();
  const personId = usePersonId();
  const { t, locale } = useLocale();
  const home = useCached(`home:${personId}`, () => api.home(personId));
  return (
    <Screen title={t("app.name")} headerEnd={
      <Button label={t("home.settings")} variant="secondary"
        onPress={() => nav.push({ name: "settings" })} />
    }>
      <LoadState state={home} />
      {home.status !== "ready" ? null : (
        <View style={{ gap: space.s4 }}>
          <OfflineBanner visible={home.offline} />
          <Text variant="largeTitle">
            {t("home.greeting", { name: home.data.person.name[locale] })}
          </Text>
          {home.data.jobs.length === 0 ? (
            <EmptyState title={t("home.empty")}
              detail={t("home.emptyDetail")} />
          ) : (
            <Section title={t("home.jobs")}>
              <JobGrid jobs={home.data.jobs}
                onOpen={(job) => nav.push({ name: "job", job })} />
            </Section>
          )}
        </View>
      )}
    </Screen>
  );
}
