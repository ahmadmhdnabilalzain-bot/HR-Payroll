import { View } from "react-native";
import { useApp, useNav, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import { statusKey } from "../../core/viewmodels";
import type { TeamTodayRowView } from "../../core/views";
import { useLocale } from "../../i18n/LocaleContext";
import { space } from "../../theme/tokens";
import {
  Badge, Card, EmptyState, OfflineBanner, Row, Screen, type BadgeTone,
} from "../../ui";
import { LoadState } from "../LoadState";

const TONE: Record<TeamTodayRowView["status"], BadgeTone> = {
  "present": "success", "leave": "neutral", "absent": "danger",
  "no-record": "warning",
};

/** The team today: a status word and the time since, per person. */
export function TeamScreen() {
  const { api } = useApp();
  const nav = useNav();
  const personId = usePersonId();
  const { t, locale } = useLocale();
  const list = useCached(`team:${personId}`, () => api.teamToday(personId));
  return (
    <Screen title={t("team.title")} onBack={nav.pop}>
      <LoadState state={list} />
      {list.status !== "ready" ? null : (
        <View style={{ gap: space.s4 }}>
          <OfflineBanner visible={list.offline} />
          {list.data.length === 0 ? (
            <EmptyState title={t("team.empty")} />
          ) : (
            <Card padded={false}>
              {list.data.map((r) => {
                const word = t(statusKey(r.status));
                const since = r.since === null ? ""
                  : `, ${t("team.since", { time: r.since })}`;
                return (
                  <Row key={r.employeeId} title={r.name[locale]}
                    detail={`${r.title[locale]}${since}`}
                    label={`${r.name[locale]}, ${word}${since}`}
                    trailing={<Badge text={word} tone={TONE[r.status]} />} />
                );
              })}
            </Card>
          )}
        </View>
      )}
    </Screen>
  );
}
