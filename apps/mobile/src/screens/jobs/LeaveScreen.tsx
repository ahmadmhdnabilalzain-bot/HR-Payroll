import { View } from "react-native";
import { useApp, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import { leaveCard, type LeaveRow } from "../../core/viewmodels";
import { useLocale } from "../../i18n/LocaleContext";
import { radius, space } from "../../theme/tokens";
import { useTheme } from "../../theme/useTheme";
import {
  Card, EmptyState, OfflineBanner, Screen, Section, Text,
} from "../../ui";
import { LoadState } from "../LoadState";
import { LeaveForm } from "./LeaveForm";

/** One leave type: the big available figure, a bar, two captions. */
function BalancePanel(p: { row: LeaveRow; title: string }) {
  const { colors } = useTheme();
  const { t } = useLocale();
  const { row } = p;
  const pct = Math.round(row.share * 100);
  return (
    <Card>
      <View style={{ gap: space.s2 }}>
        <Text variant="headline" bold>{p.title}</Text>
        <Text variant="largeTitle" bold>
          {t("common.days", { count: row.availableDays })}
        </Text>
        <Text variant="caption" tone="muted">
          {t("leave.availableWord")}
        </Text>
        <View accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: pct }}
          style={{ flexDirection: "row", height: 6, marginTop: space.s1,
            borderRadius: radius.pill, overflow: "hidden",
            backgroundColor: colors.border }}>
          <View style={{ width: `${pct}%`, height: 6,
            backgroundColor: colors.ink }} />
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between",
          gap: space.s3 }}>
          <Text variant="caption" tone="muted">
            {t("leave.pending", { days: row.pendingDays })}
          </Text>
          <Text variant="caption" tone="muted">
            {t("leave.taken", { days: row.takenDays })}
          </Text>
        </View>
      </View>
    </Card>
  );
}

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
              <View style={{ gap: space.s3 }}>
                {card.rows.map((r) => (
                  <BalancePanel key={r.typeId} row={r}
                    title={r.label[locale]} />
                ))}
              </View>
            )}
          </Section>
          <LeaveForm personId={personId}
            types={state.data.map((b) => ({
              value: b.typeId, label: b.label[locale],
              available: b.availableDays }))}
            onSent={state.reload} />
        </View>
      )}
    </Screen>
  );
}
