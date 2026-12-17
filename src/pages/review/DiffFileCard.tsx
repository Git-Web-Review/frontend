import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { useI18n } from "../../i18n/I18nProvider";
import type { ReviewCommit, ReviewItem } from "../../types/api";
import { targetKey } from "./comment-threads";
import { languageForPath } from "./diff-highlight";
import { DiffFileLines } from "./DiffFileLines";
import type { CommentTarget, ReviewCommentThread } from "./review-utils";

type DiffFile = ReviewItem["gitDiff"]["files"][number];

/** Height of a diff line, to keep room for the lines not rendered yet. */
const estimatedLineHeightPx = 21;

type DiffFileCardProps = {
  gitwebUrl: string;
  commit: ReviewCommit;
  file: DiffFile;
  expanded: boolean;
  onToggleExpanded: () => void;
  commentCount: number;
  viewed: boolean;
  canMarkViewed: boolean;
  savingViewed: boolean;
  onToggleViewed: () => void;
  threadsForTarget: (target: CommentTarget) => ReviewCommentThread[];
  inlineCommentTarget: CommentTarget | null;
  onToggleComment: (target: CommentTarget) => void;
  renderComposer: () => ReactNode;
  renderThreads: (threads: ReviewCommentThread[]) => ReactNode;
  anchorId: (target: CommentTarget) => string;
  onOpenLocation: (target: CommentTarget) => void;
};

export function DiffFileCard({
  gitwebUrl,
  commit,
  file,
  expanded,
  onToggleExpanded,
  commentCount,
  viewed,
  canMarkViewed,
  savingViewed,
  onToggleViewed,
  threadsForTarget,
  inlineCommentTarget,
  onToggleComment,
  renderComposer,
  renderThreads,
  anchorId,
  onOpenLocation,
}: DiffFileCardProps) {
  const { t } = useI18n();
  const language = languageForPath(file.path);
  const lineCount = useMemo(() => file.patch.split("\n").length, [file.patch]);
  const fileTarget = {
    commitHash: commit.hash,
    filePath: file.path,
    lineNumber: null,
    side: "AFTER",
  } satisfies CommentTarget;
  const fileCommentThreads = threadsForTarget(fileTarget);
  const fileComposerOpen =
    !!inlineCommentTarget &&
    targetKey(inlineCommentTarget) === targetKey(fileTarget);
  const lineComposerKey =
    inlineCommentTarget?.commitHash === commit.hash &&
    inlineCommentTarget.filePath === file.path &&
    inlineCommentTarget.lineNumber !== null
      ? targetKey(inlineCommentTarget)
      : null;

  // Lines are rendered once the card nears the screen, so a large review
  // loads without building every line up front. Files with comments, an
  // open composer or a `?file=` link are rendered at once, so their anchors
  // exist for the comment navigation.
  const [searchParams] = useSearchParams();
  const [nearScreen, setNearScreen] = useState(false);
  const placeholderRef = useRef<HTMLDivElement>(null);
  const renderLines =
    nearScreen ||
    commentCount > 0 ||
    lineComposerKey !== null ||
    searchParams.get("file") === file.path;
  useEffect(() => {
    const placeholder = placeholderRef.current;
    if (!placeholder) {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNearScreen(true);
        }
      },
      { rootMargin: "1500px 0px" },
    );
    observer.observe(placeholder);
    return () => observer.disconnect();
  }, [expanded, renderLines]);

  return (
    <div className="card mb-3" id={anchorId(fileTarget)}>
      <div
        aria-expanded={expanded}
        className="card-header py-1 d-flex align-items-center justify-content-between gap-3 diff-file-header"
        role="button"
        tabIndex={0}
        onClick={onToggleExpanded}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onToggleExpanded();
          }
        }}
      >
        <div>
          <i
            className={`bi ${expanded ? "bi-chevron-down" : "bi-chevron-right"} me-2`}
            aria-hidden="true"
          />
          <span className="fw-semibold">{file.path}</span>
          <span className="badge text-bg-secondary ms-2">{file.status}</span>
          <span className="badge text-bg-success ms-2">+{file.additions}</span>
          <span className="badge text-bg-danger ms-1">-{file.deletions}</span>
          {!expanded && commentCount ? (
            <span
              className="badge review-meta-badge ms-2"
              title={t("fileComments")}
            >
              <i className="bi bi-chat-left-text me-1" aria-hidden="true" />
              {commentCount}
            </span>
          ) : null}
          {file.oldPath ? (
            <span className="d-block small text-secondary">{file.oldPath}</span>
          ) : null}
        </div>
        <div
          className="d-flex align-items-center gap-3"
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          {canMarkViewed ? (
            <div className="form-check mb-0">
              <input
                checked={viewed}
                className="form-check-input"
                disabled={savingViewed}
                id={`file-viewed-${commit.id}:${file.path}`}
                type="checkbox"
                onChange={onToggleViewed}
              />
              <label
                className="form-check-label small"
                htmlFor={`file-viewed-${commit.id}:${file.path}`}
              >
                {t("fileViewed")}
              </label>
            </div>
          ) : null}
          <button
            className="btn btn-sm border-0 p-1"
            type="button"
            title={t("commentFile")}
            aria-label={t("commentFile")}
            onClick={() => onToggleComment(fileTarget)}
          >
            <i className="bi bi-chat-left-text" aria-hidden="true" />
          </button>
        </div>
      </div>
      {fileComposerOpen ? renderComposer() : null}
      {expanded ? renderThreads(fileCommentThreads) : null}
      {expanded && renderLines ? (
        <DiffFileLines
          patch={file.patch}
          path={file.path}
          oldPath={file.oldPath}
          language={language}
          commitHash={commit.hash}
          gitwebUrl={gitwebUrl}
          threadsForTarget={threadsForTarget}
          composerKey={lineComposerKey}
          onToggleComment={onToggleComment}
          onOpenLocation={onOpenLocation}
        />
      ) : null}
      {expanded && !renderLines ? (
        <div
          className="diff-viewer"
          ref={placeholderRef}
          style={{ height: lineCount * estimatedLineHeightPx }}
        />
      ) : null}
    </div>
  );
}
