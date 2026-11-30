import { useState } from "react";
import { View } from "react-native";
import { useApp, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import { minuteOfDay } from "../../core/clock";
import { minuteText } from "../../core/minute-text";
import { clockCard } from "../../core/viewmodels";
import type { ClockKind, TodayView } from "../../core/views";
import { clockKey, clockWorkingKey } from "../../i18n/keys";
import { useLocale } from "../../i18n/LocaleContext";
import { space } from "../../theme/tokens";
import {
  Badge, Button, Card, OfflineBanner, Screen, Section, Text,
} from "../../ui";
import { LoadState } from "../LoadState";

/** Clock in and out with the time-client rules; the API decides. */
export function TodayScreen() {
  const { api, clock, nav } = useApp();
  const personId = usePersonId();
  const { t, locale } = useLocale();
  const state = useCached(`today:${personId}`, () => api.today(personId));
  const [fresh, setFresh] = useState<TodayView | null>(null);
  const [busy, setBusy] = useState<ClockKind | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function punch(kind: ClockKind): Promise<void> {
    setBusy(kind);
    setError(null);
    try {
      setFresh(await api.punch(personId, kind, minuteOfDay(clock)));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  const view = fresh ?? (state.status === "ready" ? state.data : null);
  const card = view === null ? null : clockCard(view, locale);
  const action = (kind: ClockKind, primary: boolean) => (
    <Button key={kind} label={t(clockKey(kind))}
      variant={primary ? "primary" : "secondary"}
      working={busy === kind} workingLabel={t(clockWorkingKey(kind))}
      disabled={busy !== null && busy !== kind}
      onPress={() => void punch(kind)} />
  );
  return (
    <Screen title={t("today.title")} onBack={nav.pop}>
      <LoadState state={state} />
      {view === null || card === null ? null : (
        <View style={{ gap: space.s4 }}>
          <OfflineBanner visible={state.status === "ready" && state.offline
            && fresh === null} />
          <Card>
            <View style={{ gap: space.s2 }}>
              <Badge text={t(card.phase.key)} tone="ink" />
              <Text variant="meta" tone="muted">{t("today.worked")}</Text>
              <Text variant="largeTitle">{card.workedText}</Text>
            </View>
          </Card>
          {card.primary === null ? null : action(card.primary.kind, true)}
          {card.secondary.map((s) => action(s.kind, false))}
          {error === null ? null : (
            <Text variant="body" tone="danger" accessibilityRole="alert">
              {error}
            </Text>
          )}
          <Section title={t("today.events")}>
            {view.events.length === 0 ? (
              <Text variant="body" tone="muted">{t("today.noEvents")}</Text>
            ) : view.events.map((e, i) => (
              <Text key={`${e.kind}-${i}`} variant="body">
                {t("today.at", { what: t(clockKey(e.kind)),
                  time: minuteText(e.minute) })}
              </Text>
            ))}
          </Section>
        </View>
      )}
    </Screen>
  );
}
