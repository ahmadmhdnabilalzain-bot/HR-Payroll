import { View } from "react-native";
import { useApp, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import { daysLeftText, statusKey } from "../../core/viewmodels";
import { useLocale } from "../../i18n/LocaleContext";
import { MIN_TARGET, radius, space } from "../../theme/tokens";
import { useTheme } from "../../theme/useTheme";
import {
  Badge, Card, EmptyState, Icon, OfflineBanner, Screen, Section, Text,
} from "../../ui";
import { LoadState } from "../LoadState";

/** The person's papers and how long each has left. */
export function PapersScreen() {
  const { api, nav } = useApp();
  const personId = usePersonId();
  const { t, locale } = useLocale();
  const { colors } = useTheme();
  const state = useCached(`papers:${personId}`, () => api.papers(personId));
  return (
    <Screen title={t("papers.title")} onBack={nav.pop}>
      <LoadState state={state} />
      {state.status !== "ready" ? null : (
        <>
          <OfflineBanner visible={state.offline} />
          {state.data.length === 0 ? (
            <EmptyState title={t("papers.empty")} />
          ) : (
            <Section title={t("papers.caption")}>
              <Card padded={false}>
                {state.data.map((p, i) => {
                  const left = daysLeftText(p.daysLeft);
                  const title = p.kind[locale];
                  const detail = [t("papers.number", { number: p.number }),
                    t("papers.expires", { date: p.expiresOn }),
                    t(left.key, left.params)].join(" · ");
                  const status = t(statusKey(p.state));
                  return (
                    <View key={p.id} accessible
                      accessibilityLabel={[title, detail, status]
                        .join(", ")}
                      style={{ flexDirection: "row", alignItems: "center",
                        gap: space.s3, minHeight: MIN_TARGET,
                        padding: space.s4,
                        borderTopWidth: i === 0 ? 0 : 1,
                        borderTopColor: colors.hairline }}>
                      <View style={{ width: 40, height: 40,
                        borderRadius: radius.control,
                        backgroundColor: colors.surface2,
                        alignItems: "center", justifyContent: "center" }}>
                        <Icon name="folder" size={20} color={colors.text} />
                      </View>
                      <View style={{ flex: 1, gap: space.s1 }}>
                        <Text variant="headline">{title}</Text>
                        <Text variant="meta" tone="muted">{detail}</Text>
                      </View>
                      <Badge text={status}
                        tone={p.state === "valid" ? "success"
                          : p.state === "expiring" ? "warning" : "danger"} />
                    </View>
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
