import type { ReactNode } from "react";
import { View } from "react-native";
import { useApp, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import { periodText, statusKey } from "../../core/viewmodels";
import type { MessageKey } from "../../i18n";
import { useLocale } from "../../i18n/LocaleContext";
import { MIN_TARGET, radius, space } from "../../theme/tokens";
import { useTheme } from "../../theme/useTheme";
import {
  Badge, Card, EmptyState, Icon, Money, OfflineBanner, Pressy, Screen,
  Section, Text,
} from "../../ui";
import { LoadState } from "../LoadState";

/** One list row: a tile with an icon, a title, detail, and a trailing. */
function DocRow(p: { title: string; detail?: ReactNode;
  trailing?: ReactNode; label: string; first: boolean;
  icon: "wallet" | "folder"; onPress?: () => void }) {
  const { colors } = useTheme();
  const body = (
    <View style={{ flexDirection: "row", alignItems: "center",
      gap: space.s3, minHeight: MIN_TARGET, padding: space.s4,
      borderTopWidth: p.first ? 0 : 1, borderTopColor: colors.hairline }}>
      <View style={{ width: 40, height: 40, borderRadius: radius.control,
        backgroundColor: colors.surface2, alignItems: "center",
        justifyContent: "center" }}>
        <Icon name={p.icon} size={20} color={colors.text} />
      </View>
      <View style={{ flex: 1, gap: space.s1 }}>
        <Text variant="headline">{p.title}</Text>
        {p.detail}
      </View>
      {p.trailing}
      {p.onPress === undefined ? null
        : <Icon name="chevron" size={16} color={colors.textFaint} />}
    </View>
  );
  if (p.onPress === undefined) {
    return <View accessible accessibilityLabel={p.label}>{body}</View>;
  }
  return <Pressy label={p.label} onPress={p.onPress}>{body}</Pressy>;
}

/** The person's payslips, in the order the API returns them. */
export function PayslipsScreen() {
  const { api, nav } = useApp();
  const personId = usePersonId();
  const { t } = useLocale();
  const state = useCached(`payslips:${personId}`, () => api.payslips(personId));
  const monthName = (n: number) => t(`pay.month.${n}` as MessageKey);
  return (
    <Screen title={t("payslips.title")} onBack={nav.pop}>
      <LoadState state={state} />
      {state.status !== "ready" ? null : (
        <>
          <OfflineBanner visible={state.offline} />
          {state.data.length === 0 ? (
            <EmptyState title={t("payslips.empty")} />
          ) : (
            <Section title={t("payslips.months")}>
              <Card padded={false}>
                {state.data.map((s, i) => {
                  const title = periodText(s.month, monthName);
                  const status = t(statusKey(s.status));
                  return (
                    <DocRow key={s.id} icon="wallet" first={i === 0}
                      title={title}
                      label={[title, status].join(", ")}
                      detail={
                        <View style={{ alignSelf: "flex-start" }}>
                          <Badge text={status}
                            tone={s.status === "paid" ? "success"
                              : "warning"} />
                        </View>
                      }
                      trailing={<Money fils={s.netFils} bold
                        variant="body" />}
                      onPress={() => nav.push({ name: "payslip", id: s.id })}
                    />
                  );
                })}
              </Card>
            </Section>
          )}
        </>
      )}
    </Screen>
  );
}
