import { useState } from "react";
import { View } from "react-native";
import { useApp, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import {
  payslipRows, periodText, type PayslipRow,
} from "../../core/viewmodels";
import type { MessageKey } from "../../i18n";
import { useLocale } from "../../i18n/LocaleContext";
import { MIN_TARGET, radius, space } from "../../theme/tokens";
import { useTheme } from "../../theme/useTheme";
import {
  Button, Card, Icon, Money, OfflineBanner, Pressy, Screen, Section,
  Text,
} from "../../ui";
import { LoadState } from "../LoadState";

/** One amount line: the label, then the figure through Money. */
function LineRow(p: { row: PayslipRow; hide: boolean; first: boolean;
  bold: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center",
      gap: space.s3, minHeight: MIN_TARGET, paddingHorizontal: space.s4,
      paddingVertical: space.s2, borderTopWidth: p.first ? 0 : 1,
      borderTopColor: colors.hairline }}>
      <View style={{ flex: 1 }}>
        <Text variant="body" bold={p.bold}>{p.row.label}</Text>
      </View>
      <Money fils={p.row.signedFils} hide={p.hide} bold={p.bold} />
    </View>
  );
}

/** One payslip: the period, net pay, Hide amounts, lines, and why. */
export function PayslipDetailScreen() {
  const { api, nav, settings } = useApp();
  const personId = usePersonId();
  const { t, locale } = useLocale();
  const { colors } = useTheme();
  const route = nav.route;
  const id = route.name === "payslip" ? route.id : "";
  const state = useCached(`payslip:${personId}:${id}`,
    () => api.payslip(personId, id));
  const [hideNow, setHideNow] = useState(false);
  const locked = settings.hideAmounts;
  const hide = locked || hideNow;
  const d = state.status === "ready" ? state.data : null;
  const rows = d === null ? null : payslipRows(d, locale, hide);
  const monthName = (n: number) => t(`pay.month.${n}` as MessageKey);
  return (
    <Screen title={t("payslips.detail")} onBack={nav.pop}>
      <LoadState state={state} />
      {d === null || rows === null || state.status !== "ready" ? null : (
        <View style={{ gap: space.s5 }}>
          <OfflineBanner visible={state.offline} />
          <Card>
            <View style={{ gap: space.s1 }}>
              <Text variant="meta" tone="muted">{rows.employer}</Text>
              <Text variant="title" accessibilityRole="header">
                {periodText(rows.month, monthName)}
              </Text>
            </View>
            <View style={{ gap: space.s1, marginTop: space.s4 }}>
              <Text variant="meta" tone="muted">{t("payslips.net")}</Text>
              <Money fils={d.netFils} variant="largeTitle" hide={hide} />
            </View>
          </Card>
          <Card padded={false}>
            <Pressy label={hide ? t("payslips.show") : t("payslips.hide")}
              hint={locked ? t("payslips.hideNow") : undefined}
              disabled={locked}
              onPress={() => { setHideNow((v) => !v); }}
              style={{ flexDirection: "row", alignItems: "center",
                gap: space.s3, minHeight: MIN_TARGET + space.s2,
                paddingHorizontal: space.s4 }}>
              <Icon name={hide ? "eye" : "eyeOff"} size={20}
                color={locked ? colors.textFaint : colors.text} />
              <Text variant="body" tone={locked ? "faint" : "text"}>
                {hide ? t("payslips.show") : t("payslips.hide")}
              </Text>
            </Pressy>
          </Card>
          {rows.earnings.length === 0 ? null : (
            <Section title={t("payslips.earnings")}>
              <Card padded={false}>
                {rows.earnings.map((r, i) => (
                  <LineRow key={r.id} row={r} hide={hide}
                    first={i === 0} bold={false} />
                ))}
              </Card>
            </Section>
          )}
          {rows.deductions.length === 0 ? null : (
            <Section title={t("payslips.deductions")}>
              <Card padded={false}>
                {rows.deductions.map((r, i) => (
                  <LineRow key={r.id} row={r} hide={hide}
                    first={i === 0} bold={false} />
                ))}
              </Card>
            </Section>
          )}
          {rows.totals.length === 0 ? null : (
            <Card padded={false}>
              {rows.totals.map((r, i) => (
                <LineRow key={r.id} row={r} hide={hide}
                  first={i === 0} bold />
              ))}
            </Card>
          )}
          <Section title={t("payslips.why")}>
            <Card padded={false}>
              {rows.steps.map((s, i) => {
                const text = s.text ?? t("payslips.explainHidden");
                const source = s.source === null ? null
                  : t("payslips.source", { source: s.source });
                const spoken = [t("payslips.step", { n: s.n }), s.title,
                  text, source ?? ""].filter((x) => x !== "").join(". ");
                return (
                  <View key={s.lineId} accessible
                    accessibilityLabel={spoken}
                    style={{ flexDirection: "row", gap: space.s3,
                      minHeight: MIN_TARGET, padding: space.s4,
                      borderTopWidth: i === 0 ? 0 : 1,
                      borderTopColor: colors.hairline }}>
                    <View style={{ width: 28, height: 28,
                      borderRadius: radius.pill,
                      backgroundColor: colors.surface2,
                      alignItems: "center", justifyContent: "center" }}>
                      <Text variant="caption" bold>{String(s.n)}</Text>
                    </View>
                    <View style={{ flex: 1, gap: space.s1 }}>
                      <Text variant="headline">{s.title}</Text>
                      <Text variant="body">{text}</Text>
                      {source === null ? null : (
                        <Text variant="caption" tone="muted">{source}</Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </Card>
          </Section>
          <Button label={t("common.back")} variant="secondary"
            onPress={nav.pop} />
        </View>
      )}
    </Screen>
  );
}
