import { View } from "react-native";
import { useApp, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import { useLocale } from "../../i18n/LocaleContext";
import { space } from "../../theme/tokens";
import {
  Badge, Card, EmptyState, OfflineBanner, Row, Screen, Text,
} from "../../ui";
import { LoadState } from "../LoadState";
import { OpenOnWeb } from "./OpenOnWeb";

/** Documents to sign: a read only list; signing is on the web. */
export function SignScreen() {
  const { api, nav } = useApp();
  const personId = usePersonId();
  const { t, locale } = useLocale();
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
            <View style={{ gap: space.s3 }}>
              <Text variant="meta" tone="muted">{t("sign.webHint")}</Text>
              {state.data.map((d) => (
                <Card key={d.id} padded={false}>
                  <Row title={d.title[locale]}
                    trailing={<Badge
                      text={t(d.signed ? "sign.signed" : "sign.toSign")}
                      tone={d.signed ? "success" : "warning"} />} />
                  {d.signed ? null : (
                    <View style={{ padding: space.s3 }}>
                      <OpenOnWeb path={"me/documents"} />
                    </View>
                  )}
                </Card>
              ))}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}
