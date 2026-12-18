import { useEffect, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { SkeletonStatus } from "../../components/Skeleton";
import { useI18n } from "../../i18n/I18nProvider";
import type { ReviewCommit, ReviewDiffFile } from "../../types/api";
import { targetKey } from "./comment-threads";
import { DiffLinesSkeleton } from "./DiffSkeleton";
import { languageForPath } from "./diff-highlight";
import {
  DiffFileLines,
  estimatedLineHeightPx,
  LazyBlock,
} from "./DiffFileLines";
import type { CommentTarget, ReviewCommentThread } from "./review-utils";

type DiffFile = ReviewDiffFile;

type DiffFileCardProps = {
  gitwebUrl: string;
  commit: ReviewCommit;
  file: DiffFile;
  /** The full patch, `null` until loaded: `file.patch` is only its header. */
  patch: string | null;
  onNeedPatch: (commit: ReviewCommit, path: string) => void;
  expanded: boolean;
  onToggleExpanded: () => void;
  commentCount: number;
  lineThreads: ReviewCommentThread[];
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
  patch,
  onNeedPatch,
  expanded,
  onToggleExpanded,
  commentCount,
  lineThreads,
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

  // Files with comments, an open composer or a `?file=` link load at once,
  // so the comment navigation finds their anchors.
  const [searchParams] = useSearchParams();
  const eager =
    commentCount > 0 ||
    lineComposerKey !== null ||
    searchParams.get("file") === file.path;

  // Changed lines, plus some context, until the patch is there.
  const placeholderHeight =
    (file.additions + file.deletions + 8) * estimatedLineHeightPx;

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
      {expanded ? (
        <LazyBlock eager={eager} height={placeholderHeight}>
          {() => (
            <FilePatch
              commit={commit}
              path={file.path}
              patch={patch}
              onNeedPatch={onNeedPatch}
              height={placeholderHeight}
            >
              {(fullPatch) => (
                <DiffFileLines
                  patch={fullPatch}
                  path={file.path}
                  oldPath={file.oldPath}
                  language={language}
                  commitHash={commit.hash}
                  gitwebUrl={gitwebUrl}
                  threadsForTarget={threadsForTarget}
                  lineThreads={lineThreads}
                  composerKey={lineComposerKey}
                  onToggleComment={onToggleComment}
                  onOpenLocation={onOpenLocation}
                />
              )}
            </FilePatch>
          )}
        </LazyBlock>
      ) : null}
    </div>
  );
}

/** Asks for the patch of a file once rendered, a loading box until then. */
function FilePatch({
  commit,
  path,
  patch,
  onNeedPatch,
  height,
  children,
}: {
  commit: ReviewCommit;
  path: string;
  patch: string | null;
  onNeedPatch: (commit: ReviewCommit, path: string) => void;
  height: number;
  children: (patch: string) => ReactNode;
}) {
  const { t } = useI18n();
  const loaded = patch !== null;
  useEffect(() => {
    if (!loaded) {
      onNeedPatch(commit, path);
    }
  }, [loaded, commit, path, onNeedPatch]);

  return patch !== null ? (
    children(patch)
  ) : (
    <SkeletonStatus className="diff-viewer" label={t("loadingDiff")}>
      <div className="overflow-hidden" style={{ height }}>
        {/* The box keeps the full height; the rows only fill the first screen. */}
        <DiffLinesSkeleton
          lines={Math.min(40, Math.ceil(height / estimatedLineHeightPx))}
        />
      </div>
    </SkeletonStatus>
  );
}
