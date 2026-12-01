import { View } from "react-native";
import { clockCard } from "../core/viewmodels";
import type { ClockKind, TodayView } from "../core/views";
import { clockWorkingKey } from "../i18n/keys";
import { useLocale } from "../i18n/LocaleContext";
import { space } from "../theme/tokens";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card } from "./Card";
import { Text } from "./Text";

export interface ClockCardProps {
  view: TodayView;
  /** The kind being punched now: its button shows its working word. */
  busy: ClockKind | null;
  onPunch: (kind: ClockKind) => void;
}

/** The day at a glance: phase, shift, worked time and the punches. */
export function ClockCard(p: ClockCardProps) {
  const { t, locale } = useLocale();
  const card = clockCard(p.view, locale);
  const { busy } = p;
  const primary = card.primary;
  const other = (kind: ClockKind) => busy !== null && busy !== kind;
  return (
    <Card>
      <View style={{ gap: space.s4 }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Badge text={t(card.phase.key)} tone="ink" />
        </View>
        <View style={{ gap: space.s1 }}>
          <Text variant="meta" tone="muted">{t("today.shift.caption")}</Text>
          <Text variant="body">
            {t(card.shift.key, card.shift.name === null ? card.shift.params
              : { ...card.shift.params, label: t(card.shift.name) })}
          </Text>
        </View>
        <View style={{ gap: space.s1 }}>
          <Text variant="largeTitle">{card.workedText}</Text>
          <Text variant="meta" tone="muted">{t("today.worked")}</Text>
        </View>
        {primary === null ? null : (
          <Button label={t(primary.label.key)} variant="primary"
            working={busy === primary.kind}
            workingLabel={t(clockWorkingKey(primary.kind))}
            disabled={other(primary.kind)}
            onPress={() => p.onPunch(primary.kind)} />
        )}
        {card.secondary.length === 0 ? null : (
          <View style={{ gap: space.s2 }}>
            {card.secondary.map((s) => (
              <Button key={s.kind} label={t(s.label.key)}
                variant="secondary"
                working={busy === s.kind}
                workingLabel={t(clockWorkingKey(s.kind))}
                disabled={other(s.kind)}
                onPress={() => p.onPunch(s.kind)} />
            ))}
          </View>
        )}
      </View>
    </Card>
  );
}
