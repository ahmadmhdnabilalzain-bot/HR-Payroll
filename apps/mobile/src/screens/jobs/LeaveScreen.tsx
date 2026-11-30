import { View } from "react-native";
import { useApp, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import { leaveCard } from "../../core/viewmodels";
import { useLocale } from "../../i18n/LocaleContext";
import { space } from "../../theme/tokens";
import {
  Card, EmptyState, OfflineBanner, Row, Screen, Section, Text,
} from "../../ui";
import { LoadState } from "../LoadState";
import { LeaveForm } from "./LeaveForm";

/** Leave balances, and a form to ask for leave. */
export function LeaveScreen() {
  const { api, nav } = useApp();
  const personId = usePersonId();
  const { t, locale } = useLocale();
  const state = useCached(
    `leave:${personId}`, () => api.leaveBalances(personId));
  const card = state.status === "ready" ? leaveCard(state.data) : null;
  return (
    <Screen title={t("leave.title")} onBack={nav.pop}>
      <LoadState state={state} />
      {state.status !== "ready" || card === null ? null : (
        <View style={{ gap: space.s4 }}>
          <OfflineBanner visible={state.offline} />
          <Section title={t("leave.balance")}>
            {card.rows.length === 0 ? (
              <EmptyState title={t("leave.empty")} />
            ) : (
              <Card padded={false}>
                {card.rows.map((r) => (
                  <Row key={r.typeId} title={r.label[locale]}
                    detail={[r.pending, r.taken].flatMap((k) => k === null
                      ? [] : [t(k.key, k.params)]).join(" · ")}
                    trailing={<Text variant="body" bold>
                      {t(r.available.key, r.available.params)}
                    </Text>} />
                ))}
              </Card>
            )}
          </Section>
          <LeaveForm personId={personId}
            types={state.data.map((b) => ({
              value: b.typeId, label: b.label[locale] }))}
            onSent={state.reload} />
        </View>
      )}
    </Screen>
  );
}
