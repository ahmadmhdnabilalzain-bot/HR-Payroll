import { View } from "react-native";
import { useApp } from "../app/AppContext";
import { useCached } from "../app/useCached";
import { useLocale } from "../i18n/LocaleContext";
import { space } from "../theme/tokens";
import { Card, EmptyState, Row, Screen, Text, Wordmark } from "../ui";
import { LoadState } from "./LoadState";

/** Pick a named person; there is no password in the demo. */
export function SignInScreen() {
  const { api, signIn } = useApp();
  const { t, locale } = useLocale();
  const people = useCached("people", () => api.people());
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
          {people.data.map((p) => (
            <Row key={p.id} title={p.name[locale]}
              detail={`${p.title[locale]} · ${p.roleWord[locale]}`}
              onPress={() => signIn(p.id)} />
          ))}
        </Card>
      )}
      <Text variant="meta" tone="muted">{t("signin.noPassword")}</Text>
      <Text variant="meta" tone="muted" bold>{t("app.demoNote")}</Text>
    </Screen>
  );
}
