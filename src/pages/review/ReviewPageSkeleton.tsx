import { SkeletonBar, SkeletonStatus } from "../../components/Skeleton";
import { useI18n } from "../../i18n/I18nProvider";
import type { ReviewTab } from "./review-utils";
import {
  DiscussionTabSkeleton,
  FilesTabSkeleton,
  OverviewTabSkeleton,
} from "./ReviewTabSkeletons";

const TABS = [
  { id: "overview", icon: "bi-info-circle", label: "overview", count: false },
  { id: "files", icon: "bi-file-diff", label: "filesChanged", count: true },
  {
    id: "comments",
    icon: "bi-chat-square-text",
    label: "discussion",
    count: true,
  },
] as const;

/**
 * The review page while it loads: the chrome of ReviewHeader (actions,
 * title, badges, tabs) and the active tab's body, with bars for the data.
 * The tabs already switch, so the right skeleton shows for the chosen tab.
 */
export function ReviewPageSkeleton({
  activeTab,
  onTabChange,
}: {
  activeTab: ReviewTab;
  onTabChange: (tab: ReviewTab) => void;
}) {
  const { t } = useI18n();

  return (
    <SkeletonStatus className="review-page" label={t("loadingReview")}>
      <div className="d-flex justify-content-end gap-2 mb-3">
        <SkeletonBar kind="btn" width="38px" />
        <SkeletonBar kind="btn" width="110px" />
        <SkeletonBar kind="btn" width="96px" />
      </div>

      <div className="card-header border-bottom-0">
        <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
          <div className="flex-grow-1">
            <SkeletonBar kind="title" width="55%" />
            <SkeletonBar width="35%" />
          </div>
          <div className="d-flex align-items-center gap-2">
            <SkeletonBar kind="pill" width="90px" />
            <SkeletonBar kind="pill" width="36px" />
            <SkeletonBar kind="pill" width="72px" />
          </div>
        </div>
      </div>
      <div className="card-header p-0 border-bottom">
        <ul className="nav nav-tabs card-header-tabs px-3 pt-2">
          {TABS.map((tab) => (
            <li className="nav-item" key={tab.id}>
              <button
                className={
                  activeTab === tab.id ? "nav-link active" : "nav-link"
                }
                type="button"
                onClick={() => onTabChange(tab.id)}
              >
                <i className={`bi ${tab.icon} me-1`} aria-hidden="true" />
                {t(tab.label)}
                {tab.count ? (
                  <span
                    aria-hidden="true"
                    className="skeleton skeleton-count ms-2"
                  />
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="card card-info card-outline review-workbench">
        {activeTab === "overview" ? <OverviewTabSkeleton /> : null}
        {activeTab === "files" ? <FilesTabSkeleton /> : null}
        {activeTab === "comments" ? <DiscussionTabSkeleton /> : null}
      </div>
    </SkeletonStatus>
  );
}
