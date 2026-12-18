import {
  barWidth,
  SkeletonBar,
  SkeletonBox,
  SkeletonField,
} from "../../components/Skeleton";
import { GitBranchIcon } from "../../components/GitBranchIcon";
import { useI18n } from "../../i18n/I18nProvider";
import { CommitCardSkeleton, DiffFileCardSkeleton } from "./DiffSkeleton";
import { cachedReviewFields } from "./hooks/useReviewData";

// The body of each review tab, with the markup of OverviewTabPanel,
// FilesTabPanel and CommentsTabPanel: real labels and elements, bars in
// place of the data, so the content lands where its placeholder was.

const SOURCE_ITEMS = [
  { icon: <i className="bi bi-box" />, label: "sourceProject" },
  { icon: <GitBranchIcon />, label: "sourceBranch" },
  { icon: <i className="bi bi-git" />, label: "sourceCommit" },
  { icon: <i className="bi bi-clock-history" />, label: "gitwebFetchedAt" },
] as const;

/** The opener line, excerpt and footer of a collapsed conversation. */
function ThreadSummarySkeleton({
  index,
  compact,
}: {
  index: number;
  compact: boolean;
}) {
  const { t } = useI18n();

  return (
    <div className="comment-thread-identity">
      <div className="comment-thread-line">
        <span className="comment-thread-author">
          <SkeletonBar inline width="70px" />
        </span>{" "}
        <span className="comment-thread-time">
          <SkeletonBar inline width={compact ? "90px" : "210px"} />
        </span>{" "}
        {compact ? null : (
          <SkeletonBox
            className="badge review-status-badge"
            text={t("commentOpenState")}
          />
        )}
      </div>
      {compact ? null : (
        <div className="comment-thread-line">
          <SkeletonBox
            className="comment-thread-target"
            text="port_init.c:12 →"
          />
        </div>
      )}
      <div className="comment-thread-excerpt markdown-body">
        <p>
          <SkeletonBar inline width={barWidth(index, 70)} />
        </p>
      </div>
      <div className="comment-thread-footer">
        <span>
          <SkeletonBar inline width="90px" />
        </span>{" "}
        <span className="comment-thread-link">{t("expandConversation")}</span>
      </div>
    </div>
  );
}

/** The done switch and chevron of a thread header. */
function ThreadControlsSkeleton({ short }: { short: boolean }) {
  const { t } = useI18n();

  return (
    <div className="comment-thread-controls">
      <SkeletonBox
        className="comment-done-button"
        text={
          <>
            <i className="bi bi-check2" />
            {short ? t("commentDone") : t("markCommentDone")}
          </>
        }
      />
      <span className="comment-thread-toggle">
        <i className="bi bi-chevron-down" aria-hidden="true" />
      </span>
    </div>
  );
}

/** A conversation card of the discussion tab, collapsed. */
function ThreadCardSkeleton({ index }: { index: number }) {
  return (
    <div className="review-comment-card">
      <div className="comment-thread-header">
        <SkeletonBox className="user-avatar" text="AB" />
        <ThreadSummarySkeleton compact={false} index={index} />
        <ThreadControlsSkeleton short={false} />
      </div>
    </div>
  );
}

/** The review fields of ReviewFieldValues, from the last list seen. */
function ReviewFieldsSkeleton() {
  const { t } = useI18n();
  const fields = cachedReviewFields();

  if (!fields.length) {
    return null;
  }

  return (
    <div className="mb-3">
      <span className="form-label d-block">{t("reviewFields")}</span>
      {fields.map((field) => (
        <div className="mb-2" key={field.id}>
          <span className="form-label small mb-1 d-inline-block">
            {field.name}
          </span>
          <div className="input-group input-group-sm">
            <SkeletonField rows={field.type === "TEXT" ? 3 : undefined} />
          </div>
        </div>
      ))}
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
              <div className="review-readonly-value text-break">
                <SkeletonBar width="70%" />
              </div>
            </dd>
            <dt>{t("description")}</dt>
            <dd>
              <div className="review-readonly-value">
                {/* pre-wrap text in a line-clamp box: one inline run holding a line,
                    a blank line and a line. */}
                <div className="review-description">
                  <span>
                    <SkeletonBar inline width="300px" />
                    {"\n\n"}
                    <SkeletonBar inline width="420px" />
                  </span>
                </div>
              </div>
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
                  <SkeletonBar inline width="70%" />
                </span>
              </div>
            ))}
          </div>
          <dl className="row mb-0 small">
            <dt className="col-4">{t("gitwebUrl")}</dt>
            <dd className="col-8">
              <SkeletonBar inline width="80%" />
            </dd>
            <dt className="col-4">{t("updatedAt")}</dt>
            <dd className="col-8">
              <SkeletonBar inline width="40%" />
            </dd>
          </dl>
        </div>
        <div className="col-lg-5">
          <section className="reviewer-acks mb-3">
            <header className="reviewer-acks-header">
              <span className="form-label mb-0">{t("reviewerAcks")}</span>
              <span className="text-secondary small">
                <SkeletonBar inline width="130px" />
              </span>
            </header>
            <ul className="reviewer-acks-list">
              {[0, 1, 2].map((index) => (
                <li className="reviewer-acks-row" key={index}>
                  <SkeletonBox className="user-avatar" text="AB" />
                  <span className="reviewer-acks-name text-truncate">
                    <SkeletonBar inline width={`${90 - index * 15}px`} />
                  </span>
                  <span className="reviewer-acks-state">
                    <SkeletonBar inline width="100px" />
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <div className="mb-3">
            <span className="form-label d-block">{t("owner")}</span>
            <SkeletonBox className="badge text-bg-secondary" text="owner" />
          </div>
          <div className="mb-3">
            <div className="reviewer-search-select">
              <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                <span className="form-label mb-0">{t("reviewers")}</span>
                <SkeletonBox
                  className="btn btn-success btn-sm d-inline-flex align-items-center justify-content-center reviewer-add-button"
                  text={<i className="bi bi-plus-lg" />}
                />
              </div>
              <div className="reviewer-selected-list mb-2">
                {[0, 1, 2].map((index) => (
                  <span className="reviewer-selected-chip" key={index}>
                    <SkeletonBox className="user-avatar" text="AB" />
                    <span className="reviewer-selected-identity">
                      <span className="fw-semibold">
                        <SkeletonBar inline width="60px" />
                      </span>
                      <span className="reviewer-selected-email">
                        <SkeletonBar inline width="150px" />
                      </span>
                    </span>
                  </span>
                ))}
              </div>
            </div>
          </div>
          <ReviewFieldsSkeleton />
        </div>
      </div>
      <div className="mt-4">
        <div className="d-flex align-items-center justify-content-between gap-3 mb-2">
          <h5 className="mb-0">
            <i className="bi bi-chat-left-text me-2" aria-hidden="true" />
            {t("reviewComments")}
          </h5>
          <SkeletonBox
            className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-2"
            text={
              <>
                <i className="bi bi-plus-lg" />
                {t("commentReview")}
              </>
            }
          />
        </div>
        <div className="diff-inline-comments">
          <div className="diff-inline-comment">
            <div className="comment-thread-header">
              <SkeletonBox className="user-avatar" text="AB" />
              <ThreadSummarySkeleton compact index={0} />
              <ThreadControlsSkeleton short />
            </div>
          </div>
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
        <div className="dropdown position-relative flex-grow-1 min-w-0">
          <div className="btn btn-outline-secondary w-100 d-flex align-items-center gap-2 review-commit-nav-toggle">
            <SkeletonBox
              className="badge review-meta-badge flex-shrink-0"
              text="1/2"
            />
            <span className="font-monospace small flex-shrink-0">
              <SkeletonBar inline width="96px" />
            </span>
            <span className="text-truncate flex-grow-1 text-start">
              <SkeletonBar inline width="45%" />
            </span>
            <SkeletonBox className="badge flex-shrink-0" text="IN REVIEW" />
            <i
              className="bi bi-chevron-down flex-shrink-0"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
      <CommitCardSkeleton
        commentButton
        filesLabel={t("commitFiles")}
        logLabel={t("gitwebLog")}
        subject={false}
      />
      <DiffFileCardSkeleton lines={12} />
      <DiffFileCardSkeleton lines={6} />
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
        <div className="discussion-filter" role="group">
          {filters.map((label, index) => (
            <span
              className={`discussion-filter-option${index ? "" : " is-active"}`}
              key={label}
            >
              {t(label)} <span className="discussion-filter-count">0</span>
            </span>
          ))}
        </div>
        <div className="discussion-toolbar-actions">
          <SkeletonBox
            className="discussion-toolbar-button"
            text={
              <>
                <i className="bi bi-chevron-expand" />
                {t("expandAllConversations")}
              </>
            }
          />
          <SkeletonBox
            className="discussion-toolbar-button discussion-sort"
            text={
              <>
                {t("sortRecentFirst")}
                <i className="bi bi-chevron-down" />
              </>
            }
          />
        </div>
      </div>
      {[0, 1].map((group) => (
        <div className="discussion-group" key={group}>
          <div className="discussion-group-header">
            <i className="bi bi-file-diff" aria-hidden="true" />
            <span className="discussion-group-label">
              <SkeletonBar inline width={`${200 - group * 50}px`} />
            </span>
            <span className="discussion-group-rule" />{" "}
            <span className="discussion-group-count">
              <SkeletonBar inline width="80px" />
            </span>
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
