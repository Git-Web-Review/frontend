import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ApiClientError, apiRequest } from "../../api/client";
import { useAuth } from "../../auth/AuthProvider";
import { SkeletonFormCard } from "../../components/Skeleton";
import { useI18n } from "../../i18n/I18nProvider";
import type { CurrentUser, GlobalSettings } from "../../types/api";
import { AdminsTab } from "./tabs/AdminsTab";
import { CronsTab } from "./tabs/CronsTab";
import { DomainsTab } from "./tabs/DomainsTab";
import { GitwebUrlRulesTab } from "./tabs/GitwebUrlRulesTab";
import { LinkRulesTab } from "./tabs/LinkRulesTab";
import { NotificationsTab } from "./tabs/NotificationsTab";
import { ProjectDefaultReviewersTab } from "./tabs/ProjectDefaultReviewersTab";
import { ProjectOwnersTab } from "./tabs/ProjectOwnersTab";
import { ReviewFieldsTab } from "./tabs/ReviewFieldsTab";
import { ServiceAccountsTab } from "./tabs/ServiceAccountsTab";
import { UsersTab } from "./tabs/UsersTab";
import { UserSettingsModal } from "./UserSettingsModal";

const adminTabIds = [
  "domains",
  "notifications",
  "users",
  "admins",
  "linkRules",
  "snippetLinkRules",
  "gitwebUrlRules",
  "reviewFields",
  "projectDefaultReviewers",
  "projectOwners",
  "serviceAccounts",
  "crons",
] as const;

type AdminTab = (typeof adminTabIds)[number];

const isAdminTab = (value: string | null): value is AdminTab =>
  adminTabIds.includes(value as AdminTab);

export function AdminPage() {
  const [searchParams] = useSearchParams();
  const { idToken } = useAuth();
  const { t } = useI18n();
  const [globalSettings, setGlobalSettings] = useState<GlobalSettings | null>(
    null,
  );
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [editingUser, setEditingUser] = useState<CurrentUser | null>(null);
  const [usersReloadKey, setUsersReloadKey] = useState(0);
  const [settingsError, setSettingsError] = useState("");
  const requestedTab = searchParams.get("tab");
  const activeTab: AdminTab = isAdminTab(requestedTab)
    ? requestedTab
    : "domains";

  const loadGlobalSettings = useCallback(async () => {
    if (!idToken) {
      return;
    }

    setLoadingSettings(true);
    setSettingsError("");
    try {
      setGlobalSettings(
        await apiRequest<GlobalSettings>("/admin/settings", idToken),
      );
    } catch (error) {
      setSettingsError(
        error instanceof ApiClientError
          ? error.apiError.code
          : error instanceof Error
            ? error.message
            : "backendError",
      );
    } finally {
      setLoadingSettings(false);
    }
  }, [idToken]);

  useEffect(() => {
    void loadGlobalSettings();
  }, [loadGlobalSettings]);

  const adminTabs: { id: AdminTab; label: string; icon: string }[] = [
    { id: "domains", label: t("domain"), icon: "bi-shield-check" },
    { id: "notifications", label: t("sendTextNotification"), icon: "bi-send" },
    { id: "users", label: t("users"), icon: "bi-person-lines-fill" },
    { id: "admins", label: t("admins"), icon: "bi-people" },
    { id: "linkRules", label: t("commitLogLinkRules"), icon: "bi-link-45deg" },
    {
      id: "snippetLinkRules",
      label: t("snippetLinkRules"),
      icon: "bi-file-diff",
    },
    { id: "gitwebUrlRules", label: t("gitwebUrlRules"), icon: "bi-git" },
    {
      id: "reviewFields",
      label: t("reviewFields"),
      icon: "bi-input-cursor-text",
    },
    {
      id: "projectDefaultReviewers",
      label: t("projectDefaultReviewers"),
      icon: "bi-person-check",
    },
    {
      id: "projectOwners",
      label: t("projectOwners"),
      icon: "bi-person-badge",
    },
    {
      id: "serviceAccounts",
      label: t("serviceAccounts"),
      icon: "bi-robot",
    },
    { id: "crons", label: t("cronJobs"), icon: "bi-clock-history" },
  ];

  /** Cards of a settings tab while the settings load: real titles, bars. */
  const settingsSkeleton = (cards: { title: string; fields: number }[]) =>
    settingsError
      ? null
      : cards.map((card) => (
          <div className="col-12" key={card.title}>
            <SkeletonFormCard
              fields={card.fields}
              label={t("loadingSettings")}
              title={card.title}
            />
          </div>
        ));

  const renderActiveTab = () => {
    switch (activeTab) {
      case "domains":
        return globalSettings ? (
          <DomainsTab
            key={globalSettings.updatedAt}
            allowedDomains={globalSettings.allowedOAuthDomains}
            appName={globalSettings.appName}
            loadingSettings={loadingSettings}
            onReload={loadGlobalSettings}
          />
        ) : (
          settingsSkeleton([
            { title: t("allowedDomains"), fields: 1 },
            { title: t("appBranding"), fields: 2 },
          ])
        );
      case "notifications":
        return <NotificationsTab />;
      case "users":
        return (
          <UsersTab
            reloadKey={usersReloadKey}
            onEditUser={(user) => setEditingUser(user)}
          />
        );
      case "admins":
        return <AdminsTab />;
      case "linkRules":
        return <LinkRulesTab key="commitLog" kind="commitLog" />;
      case "snippetLinkRules":
        return <LinkRulesTab key="snippet" kind="snippet" />;
      case "gitwebUrlRules":
        return <GitwebUrlRulesTab />;
      case "reviewFields":
        return <ReviewFieldsTab />;
      case "projectDefaultReviewers":
        return <ProjectDefaultReviewersTab />;
      case "projectOwners":
        return <ProjectOwnersTab />;
      case "serviceAccounts":
        return <ServiceAccountsTab />;
      case "crons":
        return globalSettings ? (
          <CronsTab
            key={globalSettings.updatedAt}
            settings={globalSettings}
            loadingSettings={loadingSettings}
            onReload={loadGlobalSettings}
          />
        ) : (
          settingsSkeleton([{ title: t("cronJobs"), fields: 4 }])
        );
    }
  };

  return (
    <div className="row g-4">
      <div className="col-12">
        <ul className="nav nav-tabs admin-tabs" role="tablist">
          {adminTabs.map((tab) => (
            <li className="nav-item" key={tab.id} role="presentation">
              <Link
                className={`nav-link d-inline-flex align-items-center gap-2 ${activeTab === tab.id ? "active" : ""}`}
                role="tab"
                aria-selected={activeTab === tab.id}
                to={`/admin?tab=${tab.id}`}
              >
                <i className={`bi ${tab.icon}`} aria-hidden="true" />
                {tab.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {settingsError && (activeTab === "domains" || activeTab === "crons") ? (
        <div className="col-12">
          <div className="alert alert-danger mb-0">{settingsError}</div>
        </div>
      ) : null}

      {renderActiveTab()}

      {editingUser ? (
        <UserSettingsModal
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onSaved={() => setUsersReloadKey((key) => key + 1)}
        />
      ) : null}
    </div>
  );
}
