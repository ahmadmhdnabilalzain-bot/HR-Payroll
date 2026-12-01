import { useState } from "react";
import { TextInput, View } from "react-native";
import { useApp } from "../../app/AppContext";
import {
  isOverBalance, requestDays, validateLeave, type LeaveFormError,
} from "../../core/leave-form";
import { useT } from "../../i18n/LocaleContext";
import type { MessageKey } from "../../i18n/t";
import { radius, space } from "../../theme/tokens";
import { useTheme } from "../../theme/useTheme";
import { Badge, Button, Card, Row, Section, Text } from "../../ui";

export interface LeaveType { value: string; label: string; available: number }

const ERROR_KEY: Record<LeaveFormError, MessageKey> = {
  type: "leave.errType", start: "leave.errStart",
  end: "leave.errEnd", order: "leave.errOrder",
};

function DateField(p: { label: string; value: string;
  onChange: (v: string) => void; error: string | null }) {
  const { colors } = useTheme();
  const t = useT();
  return (
    <View style={{ gap: space.s1 }}>
      <Text variant="meta" tone="muted">{p.label}</Text>
      <TextInput value={p.value} onChangeText={p.onChange}
        accessibilityLabel={p.label} placeholder="YYYY-MM-DD"
        placeholderTextColor={colors.textFaint}
        autoCapitalize="none" autoCorrect={false}
        keyboardType="numbers-and-punctuation"
        style={{ fontSize: 16, minHeight: 44, color: colors.text,
          borderWidth: 1, borderRadius: radius.control,
          borderColor: p.error === null ? colors.border : colors.danger,
          backgroundColor: colors.surface, paddingHorizontal: space.s3 }} />
      {p.error === null ? null
        : <Text variant="meta" tone="danger">{p.error}</Text>}
    </View>
  );
}

/** The request form: type, first and last day, the day count, send. */
export function LeaveForm(p: { personId: string; types: LeaveType[];
  onSent: () => void }) {
  const { api } = useApp();
  const t = useT();
  const [typeId, setTypeId] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [shown, setShown] = useState<LeaveFormError[]>([]);
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(
    null);

  async function send(): Promise<void> {
    const input = { typeId, startDate: start, endDate: end };
    const errors = validateLeave(input);
    setShown(errors);
    setNote(null);
    if (errors.length > 0) return;
    setSending(true);
    try {
      await api.requestLeave(p.personId, input);
      setNote({ ok: true, text: t("leave.sent") });
      p.onSent();
    } catch (e) {
      setNote({ ok: false,
        text: e instanceof Error ? e.message : String(e) });
    } finally {
      setSending(false);
    }
  }
  const err = (k: LeaveFormError) =>
    shown.includes(k) ? t(ERROR_KEY[k]) : null;

  const days = requestDays(start, end);
  const picked = p.types.find((ty) => ty.value === typeId);
  const over = isOverBalance(days, picked?.available ?? null);
  return (
    <Section title={t("leave.request")}>
      <View style={{ gap: space.s3 }}>
        <Text variant="meta" tone="muted">{t("leave.type")}</Text>
        <Card padded={false}>
          {p.types.map((ty) => (
            <Row key={ty.value} title={ty.label}
              trailing={ty.value === typeId
                ? <Badge text="✓" tone="ink" /> : undefined}
              onPress={() => setTypeId(ty.value)} />
          ))}
        </Card>
        {err("type") === null ? null
          : <Text variant="meta" tone="danger">{err("type")}</Text>}
        <DateField label={t("leave.from")} value={start}
          onChange={setStart} error={err("start")} />
        <DateField label={t("leave.to")} value={end}
          onChange={setEnd} error={err("end") ?? err("order")} />
        {days === null ? null : (
          <View style={{ gap: space.s1 }}>
            <Text variant="headline" bold>
              {t("common.days", { count: days })}
            </Text>
            {over && picked !== undefined ? (
              <Text variant="meta" tone="warning">
                {t("leave.overBalance", {
                  days: t("common.days", { count: picked.available }),
                })}
              </Text>
            ) : null}
          </View>
        )}
        <Button label={t("leave.submit")} working={sending}
          workingLabel={t("leave.submitting")} onPress={() => void send()} />
        {note === null ? null : (
          <Text variant="body" tone={note.ok ? "success" : "danger"}
            accessibilityRole="alert">{note.text}</Text>
        )}
      </View>
    </Section>
  );
}
