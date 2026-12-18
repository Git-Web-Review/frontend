import {
  barWidth,
  SkeletonBar,
  SkeletonDiffFile,
} from "../../components/Skeleton";
import { GitBranchIcon } from "../../components/GitBranchIcon";
import { useI18n } from "../../i18n/I18nProvider";

// The body of each review tab with its real labels and bars for the data;
// the markup mirrors OverviewTabPanel, FilesTabPanel and CommentsTabPanel.

const SOURCE_ITEMS = [
  { icon: <i className="bi bi-box" />, label: "sourceProject" },
  { icon: <GitBranchIcon />, label: "sourceBranch" },
  { icon: <i className="bi bi-git" />, label: "sourceCommit" },
  { icon: <i className="bi bi-clock-history" />, label: "gitwebFetchedAt" },
] as const;

/** A collapsed conversation: avatar, author line, target, excerpt. */
function ThreadCardSkeleton({ index }: { index: number }) {
  return (
    <div className="review-comment-card">
      <div className="comment-thread-header">
        <SkeletonBar kind="avatar" width="24px" />
        <div className="comment-thread-identity flex-grow-1">
          <SkeletonBar width={barWidth(index, 40)} />
          <SkeletonBar width={barWidth(index + 1, 30)} />
          <SkeletonBar className="mb-0" width={barWidth(index + 2, 75)} />
        </div>
      </div>
    </div>
  );
}

export function OverviewTabSkeleton() {
  const { t } = useI18n();

  return (
    <div className="card-body">
      <div className="row g-4">
        <div className="col-lg-7">
          <dl className="review-description-summary mb-0 small">
            <dt>{t("reviewTitle")}</dt>
            <dd>
              <SkeletonBar kind="input" width="100%" />
            </dd>
            <dt>{t("description")}</dt>
            <dd>
              <SkeletonBar
                kind="input"
                className="skeleton-textarea"
                width="100%"
              />
            </dd>
          </dl>
          <div className="commit-summary-grid mt-3 mb-3">
            {SOURCE_ITEMS.map((item) => (
              <div className="commit-summary-item" key={item.label}>
                <span className="commit-summary-icon" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="commit-summary-label">{t(item.label)}</span>
                <span className="commit-summary-value">
                  <SkeletonBar kind="inline" width="70%" />
                </span>
              </div>
            ))}
          </div>
          <dl className="row mb-0 small">
            <dt className="col-4">{t("gitwebUrl")}</dt>
            <dd className="col-8">
              <SkeletonBar kind="inline" width="80%" />
            </dd>
            <dt className="col-4">{t("updatedAt")}</dt>
            <dd className="col-8">
              <SkeletonBar kind="inline" width="40%" />
            </dd>
          </dl>
        </div>
        <div className="col-lg-5">
          <section className="reviewer-acks mb-3">
            <header className="reviewer-acks-header">
              <span className="form-label mb-0">{t("reviewerAcks")}</span>
              <SkeletonBar kind="inline" width="90px" />
            </header>
            <ul className="reviewer-acks-list">
              {[0, 1, 2].map((index) => (
                <li className="reviewer-acks-row" key={index}>
                  <SkeletonBar kind="avatar" width="24px" />
                  <SkeletonBar kind="inline" width={barWidth(index, 55)} />
                  <SkeletonBar kind="inline" className="ms-auto" width="70px" />
                </li>
              ))}
            </ul>
          </section>
          <div className="mb-3">
            <span className="form-label d-block">{t("owner")}</span>
            <SkeletonBar kind="pill" width="160px" />
          </div>
          <div className="mb-3">
            <span className="form-label d-block">{t("reviewers")}</span>
            <SkeletonBar kind="input" width="100%" />
          </div>
        </div>
      </div>
      <div className="mt-4">
        <div className="d-flex align-items-center justify-content-between gap-3 mb-2">
          <h5 className="mb-0">
            <i className="bi bi-chat-left-text me-2" aria-hidden="true" />
            {t("reviewComments")}
          </h5>
          <SkeletonBar kind="btn" width="150px" />
        </div>
        <div className="discussion-list">
          <ThreadCardSkeleton index={0} />
        </div>
      </div>
    </div>
  );
}

export function FilesTabSkeleton() {
  const { t } = useI18n();

  return (
    <div className="card-body review-files-pane">
      <div className="review-commit-nav d-flex align-items-center gap-2 mb-3">
        <div className="btn btn-outline-secondary w-100 d-flex align-items-center gap-2 review-commit-nav-toggle">
          <SkeletonBar kind="pill" width="40px" />
          <SkeletonBar kind="inline" width="90px" />
          <SkeletonBar kind="inline" className="flex-grow-1" width="40%" />
          <SkeletonBar kind="pill" width="72px" />
          <i className="bi bi-chevron-down" aria-hidden="true" />
        </div>
      </div>
      <div className="card mb-3">
        <div className="card-header d-flex align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-2 flex-grow-1">
            <SkeletonBar kind="inline" width="40%" />
            <SkeletonBar kind="inline" width="90px" />
            <SkeletonBar kind="pill" width="72px" />
          </div>
          <SkeletonBar kind="btn" width="96px" />
        </div>
        <div className="card-header fw-semibold">{t("gitwebLog")}</div>
        <div className="card-body">
          <SkeletonBar width="60%" />
          <SkeletonBar width="85%" />
          <SkeletonBar className="mb-0" width="45%" />
        </div>
        <div className="card-header fw-semibold border-top">
          {t("commitFiles")}
        </div>
        <div className="commit-file-list">
          {[0, 1, 2].map((index) => (
            <div className="commit-file-row" key={index}>
              <SkeletonBar kind="inline" width={barWidth(index, 45)} />
            </div>
          ))}
        </div>
      </div>
      <SkeletonDiffFile lines={8} />
      <SkeletonDiffFile lines={5} />
    </div>
  );
}

export function DiscussionTabSkeleton() {
  const { t } = useI18n();
  const filters = [
    "discussionFilterOpen",
    "discussionFilterDone",
    "discussionFilterAll",
  ] as const;

  return (
    <div className="card-body">
      <div className="discussion-toolbar">
        <div className="discussion-filter">
          {filters.map((label, index) => (
            <span
              className={`discussion-filter-option${index ? "" : " is-active"}`}
              key={label}
            >
              {t(label)}{" "}
              <span className="discussion-filter-count">
                <SkeletonBar kind="inline" width="12px" />
              </span>
            </span>
          ))}
        </div>
        <div className="discussion-toolbar-actions">
          <SkeletonBar kind="inline" width="110px" />
          <SkeletonBar kind="inline" width="90px" />
        </div>
      </div>
      {[0, 1].map((group) => (
        <div className="discussion-group" key={group}>
          <div className="discussion-group-header">
            <i className="bi bi-file-diff" aria-hidden="true" />
            <SkeletonBar kind="inline" width={barWidth(group, 30)} />
            <span className="discussion-group-rule" />
          </div>
          <div className="discussion-list">
            {[0, 1].map((index) => (
              <ThreadCardSkeleton index={group * 2 + index} key={index} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
