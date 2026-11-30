import { useApp, usePersonId } from "../../app/AppContext";
import { useCached } from "../../app/useCached";
import { statusKey } from "../../core/viewmodels";
import { useLocale } from "../../i18n/LocaleContext";
import {
  Badge, Card, EmptyState, Money, OfflineBanner, Row, Screen,
} from "../../ui";
import { LoadState } from "../LoadState";

/** The person's payslips, newest as the API returns them. */
export function PayslipsScreen() {
  const { api, nav } = useApp();
  const personId = usePersonId();
  const { t } = useLocale();
  const state = useCached(`payslips:${personId}`, () => api.payslips(personId));
  return (
    <Screen title={t("payslips.title")} onBack={nav.pop}>
      <LoadState state={state} />
      {state.status !== "ready" ? null : (
        <>
          <OfflineBanner visible={state.offline} />
          {state.data.length === 0 ? (
            <EmptyState title={t("payslips.empty")} />
          ) : (
            <Card padded={false}>
              {state.data.map((s) => (
                <Row key={s.id} title={s.month}
                  trailing={<>
                    <Money fils={s.netFils} bold />
                    <Badge text={t(statusKey(s.status))}
                      tone={s.status === "paid" ? "success" : "warning"} />
                  </>}
                  onPress={() => nav.push({ name: "payslip", id: s.id })} />
              ))}
            </Card>
          )}
        </>
      )}
    </Screen>
  );
}
