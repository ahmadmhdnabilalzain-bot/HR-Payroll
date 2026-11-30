import { View } from "react-native";
import { useApp, useNav, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import { useLocale } from "../../i18n/LocaleContext";
import { space } from "../../theme/tokens";
import {
  Card, EmptyState, OfflineBanner, Row, Screen,
} from "../../ui";
import { LoadState } from "../LoadState";

/** Who is away, with their dates and reason. */
export function AwayScreen() {
  const { api } = useApp();
  const nav = useNav();
  const personId = usePersonId();
  const { t, locale } = useLocale();
  const list = useCached(`away:${personId}`, () => api.whoIsAway(personId));
  return (
    <Screen title={t("away.title")} onBack={nav.pop}>
      <LoadState state={list} />
      {list.status !== "ready" ? null : (
        <View style={{ gap: space.s4 }}>
          <OfflineBanner visible={list.offline} />
          {list.data.length === 0 ? (
            <EmptyState title={t("away.empty")} />
          ) : (
            <Card padded={false}>
              {list.data.map((a) => (
                <Row key={`${a.employeeId}:${a.from}`}
                  title={a.name[locale]}
                  detail={`${t("away.range", { from: a.from, to: a.to })}`
                    + `, ${a.reason[locale]}`} />
              ))}
            </Card>
          )}
        </View>
      )}
    </Screen>
  );
}
