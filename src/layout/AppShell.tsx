import type { ReactNode, RefObject } from "react";
import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useBranding } from "../branding/BrandingProvider";
import { useI18n } from "../i18n/I18nProvider";
import { useCloseMenusOnOutsideClick } from "../utils/useCloseMenusOnOutsideClick";
import { AccountMenu } from "./AccountMenu";
import { NotificationsMenu } from "./notifications/NotificationsMenu";
import { useNotifications } from "./notifications/useNotifications";

type AppShellProps = {
  children: ReactNode;
};

type AppView = "review" | "snippet" | "settings" | "admin" | "dashboard";

const viewFromPath = (pathname: string): AppView =>
  pathname.startsWith("/review")
    ? "review"
    : pathname.startsWith("/snippet")
      ? "snippet"
      : pathname.startsWith("/settings")
        ? "settings"
        : pathname.startsWith("/admin")
          ? "admin"
          : "dashboard";

const viewKickerKeys = {
  dashboard: "kickerReviews",
  review: "kickerReviewDetails",
  snippet: "kickerSnippet",
  settings: "kickerAccount",
  admin: "kickerAdministration",
} as const;

const viewTitleKeys = {
  dashboard: "dashboard",
  review: "reviewDetails",
  snippet: "snippet",
  settings: "settings",
  admin: "admin",
} as const;

/** Publishes the sticky top bar height as --app-header-height, so other sticky
 * elements (diff file headers) can stick right below it. */
function useHeaderHeightVar(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const header = ref.current;
    if (!header) {
      return;
    }

    const observer = new ResizeObserver(() => {
      document.documentElement.style.setProperty(
        "--app-header-height",
        `${header.offsetHeight}px`,
      );
    });
    observer.observe(header);
    return () => observer.disconnect();
  }, [ref]);
}

export function AppShell({ children }: AppShellProps) {
  const { appName, logoSrc, loaded, logoLoading } = useBranding();
  const { t } = useI18n();
  const location = useLocation();
  const notificationsRef = useRef<HTMLLIElement | null>(null);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const notifications = useNotifications();
  const activeView = viewFromPath(location.pathname);

  useCloseMenusOnOutsideClick(notificationsOpen || accountMenuOpen, [
    { ref: notificationsRef, close: () => setNotificationsOpen(false) },
    { ref: accountMenuRef, close: () => setAccountMenuOpen(false) },
  ]);
  useHeaderHeightVar(headerRef);

  return (
    <div className="app-wrapper">
      <nav ref={headerRef} className="app-header navbar navbar-expand bg-body">
        <div className="container-fluid">
          <NavLink className="app-brand" to="/dashboard">
            {logoSrc ? (
              <img alt="" className="app-brand-logo" src={logoSrc} />
            ) : !loaded || logoLoading ? (
              <span
                aria-hidden="true"
                className="skeleton app-brand-logo-skeleton"
              />
            ) : null}
            {loaded ? (
              <span className="app-brand-name">{appName || t("appName")}</span>
            ) : (
              <span
                aria-hidden="true"
                className="skeleton app-brand-name-skeleton"
              />
            )}
          </NavLink>
          <div className="app-header-end">
            <ul className="navbar-nav align-items-center">
              <NotificationsMenu
                notifications={notifications}
                open={notificationsOpen}
                setOpen={setNotificationsOpen}
                menuRef={notificationsRef}
              />
            </ul>
            <AccountMenu
              open={accountMenuOpen}
              onToggle={() => {
                setNotificationsOpen(false);
                setAccountMenuOpen((open) => !open);
              }}
              onClose={() => setAccountMenuOpen(false)}
              menuRef={accountMenuRef}
            />
          </div>
        </div>
      </nav>
      <main className="app-main" data-view={activeView}>
        <div className="app-content-header">
          <div className="container-fluid">
            <div className="row">
              <div className="col-sm-6">
                <span className="app-kicker">
                  {t(viewKickerKeys[activeView])}
                </span>
                <h3 className="mb-0">{t(viewTitleKeys[activeView])}</h3>
              </div>
            </div>
          </div>
        </div>
        <div className="app-content">
          <div className="container-fluid">{children}</div>
        </div>
      </main>
    </div>
  );
}
