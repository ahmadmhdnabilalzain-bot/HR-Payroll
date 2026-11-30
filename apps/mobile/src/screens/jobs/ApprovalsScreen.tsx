import { useState } from "react";
import { Linking, View } from "react-native";
import { useApp, useNav, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import { ApiError } from "../../core/api";
import { webUrlFor } from "../../core/links";
import { decisionLabels } from "../../core/viewmodels";
import type { ApprovalView, Decision } from "../../core/views";
import { approvalKindKey } from "../../i18n/keys";
import { useLocale } from "../../i18n/LocaleContext";
import { space } from "../../theme/tokens";
import {
  Badge, Button, Card, EmptyState, OfflineBanner, Money, Screen, Text,
} from "../../ui";
import { LoadState } from "../LoadState";

type Busy = { id: string; d: Decision } | null;

function ApprovalCard(p: {
  item: ApprovalView; busy: Busy; locked: boolean;
  onDecide(d: Decision): void;
}) {
  const { t, locale } = useLocale();
  const { item } = p;
  const labels = decisionLabels(item.kind);
  const mine = p.busy?.id === item.id ? p.busy.d : null;
  const open = () => void Linking.openURL(webUrlFor(item.webPath));
  return (
    <Card>
      <View style={{ gap: space.s2 }}>
        <View style={{ flexDirection: "row", gap: space.s2,
          alignItems: "center" }}>
          <Badge text={t(approvalKindKey(item.kind))} />
          <Text variant="meta" tone="muted">
            {t("approvals.requested", { date: item.requestedOn })}
          </Text>
        </View>
        <Text variant="headline">{item.who[locale]}</Text>
        <Text variant="body">{item.title[locale]}</Text>
        {item.amountFils === null ? null
          : <Money fils={item.amountFils} bold />}
        <View style={{ flexDirection: "row", gap: space.s2 }}>
          <View style={{ flex: 1 }}>
            <Button label={t(labels.approve)} hint={item.title[locale]}
              working={mine === "approve"}
              workingLabel={t(labels.approving)}
              disabled={p.locked && mine === null}
              onPress={() => p.onDecide("approve")} />
          </View>
          <View style={{ flex: 1 }}>
            <Button label={t("approvals.decline")} variant="secondary"
              hint={item.title[locale]} working={mine === "decline"}
              workingLabel={t("approvals.declining")}
              disabled={p.locked && mine === null}
              onPress={() => p.onDecide("decline")} />
          </View>
        </View>
        <Button label={t("common.openOnWeb")} variant="secondary"
          onPress={open} />
      </View>
    </Card>
  );
}

/** The decisions inbox: approve (or sign off) and decline. */
export function ApprovalsScreen() {
  const { api } = useApp();
  const nav = useNav();
  const personId = usePersonId();
  const { t, locale } = useLocale();
  const list = useCached(`approvals:${personId}`,
    () => api.approvals(personId));
  const [gone, setGone] = useState<readonly string[]>([]);
  const [busy, setBusy] = useState<Busy>(null);
  const [note, setNote] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  async function decide(item: ApprovalView, d: Decision): Promise<void> {
    setBusy({ id: item.id, d });
    setNote(null);
    setFailed(false);
    try {
      await api.decide(personId, item.id, d);
      setGone((g) => [...g, item.id]);
      const outcome = d === "approve"
        ? t(decisionLabels(item.kind).approved) : t("approvals.declined");
      setNote(t("approvals.confirmed",
        { outcome, title: item.title[locale] }));
    } catch (e) {
      setFailed(true);
      setNote(e instanceof ApiError ? e.message : t("common.error"));
    } finally {
      setBusy(null);
    }
  }

  const rows = list.status === "ready"
    ? list.data.filter((a) => !gone.includes(a.id)) : [];
  return (
    <Screen title={t("approvals.title")} onBack={nav.pop}>
      <LoadState state={list} />
      {list.status !== "ready" ? null : (
        <View style={{ gap: space.s4 }}>
          <OfflineBanner visible={list.offline} />
          {note === null ? null : (
            <Text variant="meta" tone={failed ? "danger" : "success"}
              accessibilityRole="alert">{note}</Text>
          )}
          {rows.length === 0 ? (
            <EmptyState title={t("approvals.empty")} />
          ) : rows.map((item) => (
            <ApprovalCard key={item.id} item={item} busy={busy}
              locked={busy !== null}
              onDecide={(d) => void decide(item, d)} />
          ))}
        </View>
      )}
    </Screen>
  );
}
