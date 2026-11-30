import { useState } from "react";
import { useApp } from "../app/AppContext";
import { demoPush } from "../core/push";
import { useLocale } from "../i18n/LocaleContext";
import {
  Button, Card, Screen, Section, Segmented, Text, ToggleRow,
} from "../ui";

type Note = "none" | "unavailable" | "not-enrolled" | "pushed" | "denied";

/** Biometric unlock, Hide amounts, language, demo push, sign out. */
export function SettingsScreen() {
  const app = useApp();
  const { t, locale } = useLocale();
  const { settings, updateSettings, biometric } = app;
  const [note, setNote] = useState<Note>("none");
  const [pushing, setPushing] = useState(false);

  async function setBiometric(on: boolean): Promise<void> {
    if (!on) { setNote("none"); updateSettings({ biometric: false }); return; }
    const avail = await biometric.available();
    if (avail !== "ready") {
      setNote(avail === "none" ? "unavailable" : "not-enrolled");
      return;
    }
    const r = await biometric.authenticate(t("settings.biometricPrompt"));
    setNote("none");
    if (r.ok) updateSettings({ biometric: true });
  }

  async function sendDemoPush(): Promise<void> {
    setPushing(true);
    try {
      const r = await demoPush(app.push, app.clock, locale);
      setNote(r === "shown" ? "pushed" : "denied");
    } finally {
      setPushing(false);
    }
  }

  const noteText: Record<Note, string | null> = {
    none: null,
    unavailable: t("settings.biometricNone"),
    "not-enrolled": t("settings.biometricNotEnrolled"),
    pushed: t("settings.demoPushSent"),
    denied: t("settings.demoPushDenied"),
  };
  return (
    <Screen title={t("settings.title")} onBack={app.nav.pop}>
      <Card padded={false}>
        <ToggleRow label={t("settings.biometric")}
          hint={t("settings.biometricHint")} value={settings.biometric}
          onChange={(v) => void setBiometric(v)} />
        <ToggleRow label={t("settings.hideAmounts")}
          hint={t("settings.hideAmountsHint")}
          value={settings.hideAmounts}
          onChange={(v) => updateSettings({ hideAmounts: v })} />
      </Card>
      <Section title={t("settings.language")}>
        <Segmented value={settings.locale}
          onChange={(v) => updateSettings({ locale: v })}
          choices={[
            { value: "en", label: t("settings.english") },
            { value: "ar", label: t("settings.arabic") },
          ]} />
      </Section>
      <Section title={t("settings.demoPush")}>
        <Text variant="meta" tone="muted">{t("settings.demoPushHint")}</Text>
        <Button label={t("settings.demoPush")} variant="secondary"
          working={pushing} workingLabel={t("common.working")}
          onPress={() => void sendDemoPush()} />
      </Section>
      {noteText[note] === null ? null : (
        <Text variant="meta" tone="warning" accessibilityRole="alert">
          {noteText[note]}
        </Text>
      )}
      <Button label={t("settings.signOut")} onPress={app.signOut} />
      <Text variant="meta" tone="muted">{t("settings.about")}</Text>
    </Screen>
  );
}
