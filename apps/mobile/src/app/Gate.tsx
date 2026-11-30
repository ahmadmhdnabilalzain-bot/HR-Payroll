import { ActivityIndicator, View } from "react-native";
import { useLocale } from "../i18n/LocaleContext";
import { space } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";
import { Button, Text, Wordmark } from "../ui";

/** Shown while the biometric check runs and if it fails. */
export function LockedScreen(p: { checking: boolean; onUnlock: () => void }) {
  const { t } = useLocale();
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, padding: space.s5,
      alignItems: "stretch", justifyContent: "center", gap: space.s4 }}>
      <Wordmark size={28} />
      <Text variant="title">{t("gate.title")}</Text>
      {p.checking ? (
        <ActivityIndicator accessibilityLabel={t("common.loading")} />
      ) : (
        <>
          <Text variant="body" tone="muted">{t("gate.failed")}</Text>
          <Button label={t("gate.unlock")} onPress={p.onUnlock} />
        </>
      )}
    </View>
  );
}
