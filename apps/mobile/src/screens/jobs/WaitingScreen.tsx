import { View } from "react-native";
import { useApp, useNav, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import { sortWaiting, statusKey } from "../../core/viewmodels";
import type { WaitingView } from "../../core/views";
import { useLocale } from "../../i18n/LocaleContext";
import { space } from "../../theme/tokens";
import {
  Badge, Card, EmptyState, OfflineBanner, Row, Screen, type BadgeTone,
} from "../../ui";
import { LoadState } from "../LoadState";

const TONE: Record<WaitingView["sla"], BadgeTone> = {
  "overdue": "danger", "due-today": "warning", "on-time": "success",
};

/** What is waiting for a decision, most urgent first. */
export function WaitingScreen() {
  const { api } = useApp();
  const nav = useNav();
  const personId = usePersonId();
  const { t, locale } = useLocale();
  const list = useCached(`waiting:${personId}`,
    () => api.waiting(personId));
  return (
    <Screen title={t("waiting.title")} onBack={nav.pop}>
      <LoadState state={list} />
      {list.status !== "ready" ? null : (
        <View style={{ gap: space.s4 }}>
          <OfflineBanner visible={list.offline} />
          {list.data.length === 0 ? (
            <EmptyState title={t("waiting.empty")} />
          ) : (
            <Card padded={false}>
              {sortWaiting(list.data).map((w) => {
                const word = t(statusKey(w.sla));
                const due = t("waiting.due", { date: w.dueOn });
                return (
                  <Row key={w.id} title={w.title[locale]}
                    detail={`${w.type[locale]}, ${due}`}
                    label={`${w.title[locale]}, ${w.type[locale]}, `
                      + `${word}, ${due}`}
                    trailing={<Badge text={word} tone={TONE[w.sla]} />} />
                );
              })}
            </Card>
          )}
        </View>
      )}
    </Screen>
  );
}
