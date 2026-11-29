import { Component, type ErrorInfo, type ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import t from "../ui/templates/templates.module.css";

const ROW = { display: "flex", flexWrap: "wrap", gap: "var(--space-2)" } as
  const;

/** What a page that threw shows: never a blank page. It uses the page
 * head's look but none of its hooks, so it still draws when the thing
 * that threw was the app's own state. */
export function CrashPanel(p: { onReset?: () => void } = {}) {
  const { t: tr } = useLocale();
  return (
    <div className={t.page} role="alert" data-crash="">
      <header className={t.head}>
        <div className={t.crumbs} aria-hidden="true" />
        <div className={t.headRow}>
          <div className={t.titleWrap}>
            <h1 className={t.title}>{tr("shell.crashTitle")}</h1>
          </div>
        </div>
        <p className={t.lede}>{tr("shell.crashHelp")}</p>
      </header>
      <p style={ROW}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => location.reload()}>
          {tr("shell.crashReload")}</button>
        {p.onReset !== undefined && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={p.onReset}>{tr("shell.resetStory")}</button>
        )}
        <a className={`${b.btn} ${b.secondary}`} href={hrefOf("home")}>
          {tr("shell.outsideBack")}</a>
      </p>
    </div>
  );
}

interface Props { resetKey: string; children: ReactNode }
interface State { failedAt: string | null }

/**
 * One boundary per route: a page that throws while it draws becomes
 * the crash panel (Reload, Back to Home) and the shell around it stays
 * up. Moving to another route (`resetKey` changes) clears it, so one
 * bad page never leaves the rest of the app blank until a reload.
 */
export class RouteBoundary extends Component<Props, State> {
  override state: State = { failedAt: null };

  static getDerivedStateFromError(): State {
    return { failedAt: "" };
  }

  static getDerivedStateFromProps(p: Props, s: State): State | null {
    if (s.failedAt === "") return { failedAt: p.resetKey };
    if (s.failedAt !== null && s.failedAt !== p.resetKey) {
      return { failedAt: null };
    }
    return null;
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    // The one place a page error is logged: a person can read it in the
    // developer tools and the monitor, when on, reads the console.
    console.error(`Page error at ${this.props.resetKey}`, error,
      info.componentStack);
  }

  override render(): ReactNode {
    return this.state.failedAt === null ? this.props.children
      : <CrashPanel />;
  }
}
