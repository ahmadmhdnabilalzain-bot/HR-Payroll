import { View } from "react-native";
import { useApp, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import { payslipRows } from "../../core/viewmodels";
import { useLocale } from "../../i18n/LocaleContext";
import { space } from "../../theme/tokens";
import {
  Button, Card, OfflineBanner, Screen, Section, Text, ToggleRow,
} from "../../ui";
import { LoadState } from "../LoadState";
import { useState } from "react";

/** One payslip: lines, net pay, Hide amounts, and Why this number. */
export function PayslipDetailScreen() {
  const { api, nav, settings } = useApp();
  const personId = usePersonId();
  const { t, locale } = useLocale();
  const route = nav.route;
  const id = route.name === "payslip" ? route.id : "";
  const state = useCached(`payslip:${personId}:${id}`,
    () => api.payslip(personId, id));
  const [hideNow, setHideNow] = useState(false);
  const hide = settings.hideAmounts || hideNow;
  const d = state.status === "ready" ? state.data : null;
  const rows = d === null ? null : payslipRows(d, locale, hide);
  return (
    <Screen title={t("payslips.detail")} onBack={nav.pop}>
      <LoadState state={state} />
      {d === null || rows === null || state.status !== "ready" ? null : (
        <View style={{ gap: space.s4 }}>
          <OfflineBanner visible={state.offline} />
          <Text variant="headline">
            {`${d.employer[locale]} · ${rows.month}`}
          </Text>
          <Card padded={false}>
            <ToggleRow label={t("payslips.hide")}
              {...(settings.hideAmounts
                ? { hint: t("payslips.hideNow") } : {})}
              value={hide} disabled={settings.hideAmounts}
              onChange={setHideNow} />
          </Card>
          <Card>
            <Text variant="meta" tone="muted">{t("payslips.net")}</Text>
            <Text variant="largeTitle">{rows.net}</Text>
          </Card>
          <Section title={t("payslips.detail")}>
            <Card>
              <View style={{ gap: space.s3 }}>
                {rows.rows.map((r) => (
                  <View key={r.id} style={{ flexDirection: "row",
                    justifyContent: "space-between", gap: space.s3 }}>
                    <View style={{ flex: 1 }}>
                      <Text variant="body" bold={r.kind === "total"}>
                        {r.label}
                      </Text>
                    </View>
                    <Text variant="body" bold={r.kind === "total"}
                      accessibilityLabel={r.masked
                        ? t("common.amountHidden") : r.amount}>
                      {r.amount}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>
          </Section>
          <Section title={t("payslips.why")}>
            <View style={{ gap: space.s3 }}>
              {d.explain.map((e) => (
                <Card key={e.lineId}>
                  <Text variant="headline">{e.title[locale]}</Text>
                  <Text variant="body">
                    {hide ? t("payslips.explainHidden")
                      : e.text[locale]}
                  </Text>
                  {hide || e.source === null ? null : (
                    <Text variant="meta" tone="muted">
                      {t("payslips.source", { source: e.source })}
                    </Text>
                  )}
                </Card>
              ))}
            </View>
          </Section>
          <Button label={t("common.back")} variant="secondary"
            onPress={nav.pop} />
        </View>
      )}
    </Screen>
  );
}
