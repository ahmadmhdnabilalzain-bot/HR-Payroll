import { View } from "react-native";
import { useApp, usePersonId, type Navigation } from "../app/AppContext";
import { useCached } from "../app/useCached";
import { useClockToday } from "../app/useClockToday";
import { hasJob, splitJobs } from "../core/viewmodels/home-tiles";
import { useLocale } from "../i18n/LocaleContext";
import { space } from "../theme/tokens";
import {
  AreaList, Avatar, Button, EmptyState, JobGrid, OfflineBanner, Screen,
  Section, TabBar, Text, type TabId,
} from "../ui";
import { ClockCard } from "../ui/ClockCard";
import { LoadState } from "./LoadState";

/** The bottom bar's taps: Home resets the stack, the rest push. */
function goTab(nav: Navigation, tab: TabId): void {
  if (tab === "home") nav.replaceRoot({ name: "home" });
  else if (tab === "settings") nav.push({ name: "settings" });
  else nav.push({ name: "job", job: tab });
}

/** The person's own jobs, from the cache-backed api.home(). */
export function HomeScreen() {
  const { api, nav } = useApp();
  const personId = usePersonId();
  const { t, locale } = useLocale();
  const home = useCached(`home:${personId}`, () => api.home(personId));
  const clock = useClockToday();
  const data = home.status === "ready" ? home.data : null;
  const offline = home.status === "ready" && home.offline;
  const split = splitJobs(data?.jobs ?? []);
  const showClock = data !== null && hasJob(data.jobs, "today")
    && clock.view !== null;
  return (
    <Screen title={t("app.name")}
      bottom={<TabBar active="home" onPress={(tab) => goTab(nav, tab)} />}
      headerEnd={
        <Button label={t("home.settings")} variant="secondary"
          onPress={() => nav.push({ name: "settings" })} />
      }>
      <LoadState state={home} />
      {data === null ? null : (
        <View style={{ gap: space.s4 }}>
          <OfflineBanner visible={offline || clock.offline} />
          <View style={{ flexDirection: "row", alignItems: "center",
            gap: space.s3 }}>
            <Avatar name={data.person.name[locale]} size={56} />
            <View style={{ flex: 1 }}>
              <Text variant="title" accessibilityRole="header">
                {t("home.greeting", { name: data.person.name[locale] })}
              </Text>
              <Text variant="meta" tone="muted">
                {data.person.roleWord[locale]}
              </Text>
            </View>
          </View>
          {data.jobs.length === 0 ? (
            <EmptyState title={t("home.empty")}
              detail={t("home.emptyDetail")} />
          ) : (
            <Section title={t("home.jobs")}>
              <View style={{ gap: space.s3 }}>
                {showClock && clock.view !== null ? (
                  <ClockCard view={clock.view} busy={clock.busy}
                    onPunch={(kind) => { void clock.punch(kind); }} />
                ) : null}
                {clock.error === null ? null : (
                  <Text variant="meta" tone="danger">{t("common.error")}</Text>
                )}
                <JobGrid jobs={split.grid}
                  onOpen={(job) => nav.push({ name: "job", job })} />
              </View>
            </Section>
          )}
          {split.more.length === 0 ? null : (
            <Section title={t("home.more")}>
              <AreaList jobs={split.more}
                onOpen={(job) => nav.push({ name: "job", job })} />
            </Section>
          )}
        </View>
      )}
    </Screen>
  );
}
