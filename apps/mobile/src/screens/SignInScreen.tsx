import { View } from "react-native";
import { useApp } from "../app/AppContext";
import { useCached } from "../app/useCached";
import { useLocale } from "../i18n/LocaleContext";
import { MIN_TARGET, space } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";
import {
  Avatar, Card, EmptyState, Icon, Pressy, Screen, Text, Wordmark,
} from "../ui";
import { LoadState } from "./LoadState";

/** Pick a named person; there is no password in the demo. */
export function SignInScreen() {
  const { api, signIn } = useApp();
  const { t, locale } = useLocale();
  const people = useCached("people", () => api.people());
  const { colors } = useTheme();
  return (
    <Screen title={t("signin.title")}>
      <View style={{ gap: space.s2 }}>
        <Wordmark size={28} />
        <Text variant="body" tone="muted">{t("signin.choose")}</Text>
      </View>
      <LoadState state={people} />
      {people.status !== "ready" ? null : people.data.length === 0 ? (
        <EmptyState title={t("signin.empty")} />
      ) : (
        <Card padded={false}>
          {people.data.map((p, i) => {
            const name = p.name[locale];
            const role = p.roleWord[locale];
            return (
              <Pressy key={p.id} label={`${name}, ${role}`}
                onPress={() => signIn(p.id)}
                style={{ minHeight: MIN_TARGET + space.s4 }}>
                <View style={{ flexDirection: "row", alignItems: "center",
                  gap: space.s3, paddingHorizontal: space.s4,
                  paddingVertical: space.s2, minHeight: MIN_TARGET + space.s4,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopColor: colors.hairline }}>
                  <Avatar name={name} size={44} />
                  <View style={{ flex: 1 }}>
                    <Text variant="body" bold>{name}</Text>
                    <Text variant="meta" tone="muted">
                      {`${p.title[locale]} · ${role}`}
                    </Text>
                  </View>
                  <Icon name="chevron" size={16} />
                </View>
              </Pressy>
            );
          })}
        </Card>
      )}
      <Text variant="meta" tone="muted">{t("signin.noPassword")}</Text>
      <Text variant="meta" tone="muted" bold>{t("app.demoNote")}</Text>
    </Screen>
  );
}
