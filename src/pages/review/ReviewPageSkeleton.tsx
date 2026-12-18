import {
  SkeletonBar,
  SkeletonBox,
  SkeletonStatus,
} from "../../components/Skeleton";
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
 * The review page while it loads, with the markup of ReviewHeader and of
 * the active tab: same elements, bars in place of the data. It draws what
 * a reviewer sees, the most common reader. The tabs already switch, so the
 * chosen tab's skeleton shows.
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
      <div className="d-flex flex-wrap align-items-center justify-content-end gap-3 mb-3">
        <div className="d-flex flex-wrap gap-2">
          <SkeletonBox
            className="btn btn-outline-primary d-inline-flex align-items-center"
            text={<i className="bi bi-box-arrow-up-right" />}
          />
          <div className="btn-group review-action-group flex-shrink-0">
            <SkeletonBox
              className="btn btn-success d-inline-flex align-items-center gap-2"
              text={
                <>
                  <i className="bi bi-check2-all" />
                  {t("ackReview")}
                </>
              }
            />
            <SkeletonBox
              className="btn btn-success dropdown-toggle dropdown-toggle-split"
              text=""
            />
          </div>
        </div>
      </div>

      <div className="card-header border-bottom-0">
        <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
          <div>
            <h3 className="card-title review-header-title">
              <SkeletonBar width="min(420px, 60vw)" />
            </h3>
            <div className="text-secondary small">
              <SkeletonBar width="220px" />
            </div>
          </div>
          <div className="d-flex align-items-center gap-2">
            <SkeletonBox
              className="badge review-meta-badge"
              text="0/0 commits"
            />
            <SkeletonBox
              className="badge review-meta-badge"
              text={
                <>
                  <i className="bi bi-people me-1" />
                  0/0 reviewers
                </>
              }
            />
            <SkeletonBox className="badge review-meta-badge" text="v1" />
            <SkeletonBox className="badge" text="IN REVIEW" />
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
                  <SkeletonBox
                    className="badge text-bg-secondary ms-2"
                    text="0"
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
