import { View } from "react-native";
import { useClockToday } from "../../app/useClockToday";
import { useApp } from "../../app/AppContext";
import { minuteText } from "../../core/minute-text";
import { clockKey } from "../../i18n/keys";
import { useLocale } from "../../i18n/LocaleContext";
import { MIN_TARGET, radius, space } from "../../theme/tokens";
import { useTheme } from "../../theme/useTheme";
import { ClockCard } from "../../ui/ClockCard";
import { OfflineBanner, Screen, Section, Text } from "../../ui";
import { LoadState } from "../LoadState";

/** Clock in and out with the time-client rules; the API decides. */
export function TodayScreen() {
  const { nav } = useApp();
  const { t } = useLocale();
  const { colors } = useTheme();
  const { view, busy, error, punch, offline, load } = useClockToday();
  return (
    <Screen title={t("today.title")} onBack={nav.pop}>
      <LoadState state={load} />
      {view === null ? null : (
        <View style={{ gap: space.s4 }}>
          <OfflineBanner visible={offline} />
          <ClockCard view={view} busy={busy}
            onPunch={(kind) => void punch(kind)} />
          {error === null ? null : (
            <Text variant="body" tone="danger" accessibilityRole="alert">
              {error}
            </Text>
          )}
          <Section title={t("today.events")}>
            {view.events.length === 0 ? (
              <Text variant="body" tone="muted">{t("today.noEvents")}</Text>
            ) : (
              <View>
                {view.events.map((e, i) => {
                  const what = t(clockKey(e.kind));
                  const time = minuteText(e.minute);
                  const last = i === view.events.length - 1;
                  return (
                    <View key={`${e.kind}-${i}`} accessible
                      accessibilityLabel={`${what}, ${time}`}
                      style={{ flexDirection: "row", alignItems: "center",
                        minHeight: MIN_TARGET, gap: space.s3,
                        borderBottomWidth: last ? 0 : 1,
                        borderColor: colors.hairline }}>
                      <View style={{ width: space.s2 + 2, height: space.s2 + 2,
                        borderRadius: radius.pill,
                        backgroundColor: colors.ink }} />
                      <View style={{ flex: 1 }}>
                        <Text variant="body">{what}</Text>
                      </View>
                      <Text variant="body" tone="muted">{time}</Text>
                    </View>
                  );
                })}
              </View>
            )}
          </Section>
        </View>
      )}
    </Screen>
  );
}
