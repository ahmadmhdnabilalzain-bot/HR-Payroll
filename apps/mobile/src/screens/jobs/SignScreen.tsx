import { Linking, View } from "react-native";
import { useApp, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import { webUrlFor } from "../../core/links";
import { useLocale } from "../../i18n/LocaleContext";
import { radius, space } from "../../theme/tokens";
import { useTheme } from "../../theme/useTheme";
import {
  Badge, Button, Card, EmptyState, Icon, OfflineBanner, Screen, Section,
  Text,
} from "../../ui";
import { LoadState } from "../LoadState";

/** Documents to sign: a card each; signing happens on the web. */
export function SignScreen() {
  const { api, nav } = useApp();
  const personId = usePersonId();
  const { t, locale } = useLocale();
  const { colors } = useTheme();
  const state = useCached(
    `sign:${personId}`, () => api.documentsToSign(personId));
  return (
    <Screen title={t("sign.title")} onBack={nav.pop}>
      <LoadState state={state} />
      {state.status !== "ready" ? null : (
        <>
          <OfflineBanner visible={state.offline} />
          {state.data.length === 0 ? (
            <EmptyState title={t("sign.empty")} />
          ) : (
            <View style={{ gap: space.s4 }}>
              <Text variant="meta" tone="muted">{t("sign.webHint")}</Text>
              <Section title={t("sign.docs")}>
                <View style={{ gap: space.s3 }}>
                  {state.data.map((d) => {
                    const status = t(d.signed ? "sign.signed"
                      : "sign.toSign");
                    return (
                      <Card key={d.id}>
                        <View style={{ flexDirection: "row",
                          alignItems: "center", gap: space.s3 }}>
                          <View style={{ width: 40, height: 40,
                            borderRadius: radius.control,
                            backgroundColor: colors.surface2,
                            alignItems: "center",
                            justifyContent: "center" }}>
                            <Icon name="pen" size={20} color={colors.text} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text variant="headline">{d.title[locale]}</Text>
                          </View>
                          <Badge text={status}
                            tone={d.signed ? "success" : "warning"} />
                        </View>
                        {d.signed ? null : (
                          <View style={{ marginTop: space.s3 }}>
                            <Button label={t("sign.button")}
                              hint={t("sign.webHint")}
                              onPress={() => {
                                void Linking.openURL(
                                  webUrlFor("me/documents"));
                              }} />
                          </View>
                        )}
                      </Card>
                    );
                  })}
                </View>
              </Section>
            </View>
          )}
        </>
      )}
    </Screen>
  );
}
