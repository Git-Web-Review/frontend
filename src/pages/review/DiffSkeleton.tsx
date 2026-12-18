import { barWidth, SkeletonBar, SkeletonBox } from "../../components/Skeleton";

/** Diff rows with the real row markup, so each one is a real line tall. */
export function DiffLinesSkeleton({ lines }: { lines: number }) {
  return Array.from({ length: lines }, (_, index) => (
    <div className="diff-line-block" key={index}>
      <div className="diff-line">
        <span className="diff-comment-button" />
        <span className="diff-line-number" />
        <code className="diff-line-code">
          <SkeletonBar inline width={barWidth(index * 3, 70)} />
        </code>
      </div>
    </div>
  ));
}

/** A diff file card as DiffFileCard and SnippetFileCard draw it. */
export function DiffFileCardSkeleton({ lines }: { lines: number }) {
  return (
    <div className="card mb-3">
      <div className="card-header py-1 d-flex align-items-center justify-content-between gap-3 diff-file-header">
        <div>
          <i className="bi bi-chevron-down me-2" aria-hidden="true" />
          <span className="fw-semibold">
            <SkeletonBar inline width="260px" />
          </span>
          <SkeletonBox className="badge ms-2" text="modified" />
          <SkeletonBox className="badge ms-2" text="+00" />
          <SkeletonBox className="badge ms-1" text="-00" />
        </div>
        <SkeletonBox className="btn btn-sm border-0 p-1" text="00" />
      </div>
      <div className="diff-viewer">
        <DiffLinesSkeleton lines={lines} />
      </div>
    </div>
  );
}

/**
 * The commit card above the diffs (FilesTabPanel, SnippetCommits): an
 * optional subject header, the commit log and the list of its files.
 */
export function CommitCardSkeleton({
  subject,
  logLabel,
  filesLabel,
  commentButton,
}: {
  subject: boolean;
  logLabel: string;
  filesLabel: string;
  commentButton: boolean;
}) {
  return (
    <div className="card mb-3">
      {subject ? (
        <div className="card-header d-flex flex-wrap align-items-center gap-2">
          <span className="fw-semibold text-break">
            <SkeletonBar inline width="300px" />
          </span>
          <span className="font-monospace small text-secondary">
            <SkeletonBar inline width="96px" />
          </span>
        </div>
      ) : null}
      <details className="review-log-card" open>
        <summary className="card-header fw-semibold">
          <span className="d-flex align-items-center justify-content-between gap-3">
            <span className="d-inline-flex align-items-center gap-2">
              {logLabel}
              <i
                className="bi bi-chevron-down review-log-chevron"
                aria-hidden="true"
              />
            </span>
            {commentButton ? (
              <SkeletonBox
                className="btn btn-sm border-0 p-1"
                text={<i className="bi bi-chat-left-text" />}
              />
            ) : null}
          </span>
        </summary>
        <pre className="card-body mb-0 review-log-body">
          <SkeletonBar width="40%" />
          {"\n"}
          <SkeletonBar width="55%" />
          <SkeletonBar width="35%" />
          {"\n"}
          <SkeletonBar width="50%" />
        </pre>
      </details>
      <details className="review-log-card commit-file-list-card" open>
        <summary className="card-header fw-semibold">
          <span className="d-inline-flex align-items-center gap-2">
            {filesLabel}
            <SkeletonBox className="badge review-meta-badge" text="0" />
            <i
              className="bi bi-chevron-down review-log-chevron"
              aria-hidden="true"
            />
          </span>
        </summary>
        <div className="commit-file-list">
          {[0, 1].map((index) => (
            <div className="commit-file-row" key={index}>
              <span className="commit-file-path text-break">
                <SkeletonBar inline width={`${220 - index * 60}px`} />
              </span>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
