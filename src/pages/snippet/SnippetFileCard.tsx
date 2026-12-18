import { useCallback, useMemo, useState } from "react";
import { useI18n } from "../../i18n/I18nProvider";
import type { ReviewDiffFile } from "../../types/api";
import { diffAnchorId, targetKey } from "../review/comment-threads";
import { DiffFileLines } from "../review/DiffFileLines";
import { languageForPath } from "../review/diff-highlight";
import type { CommentTarget } from "../review/review-utils";
import type { SnippetFileLink } from "./snippet-links";
import { sameTarget } from "./snippet-threads";
import type { SnippetComments } from "./useSnippetComments";

/** One file of a snippet: the review's diff card, with its comments. */
export function SnippetFileCard({
  file,
  gitwebUrl,
  commitKey,
  commitHash,
  fileLink,
  comments,
}: {
  file: ReviewDiffFile;
  gitwebUrl: string;
  /** The commit's hash, or `#<index>` for a pasted commit without one. */
  commitKey: string;
  commitHash: string | null;
  fileLink: SnippetFileLink | null;
  comments: SnippetComments;
}) {
  const { t } = useI18n();
  const lineLink = useMemo(
    () =>
      fileLink
        ? (side: "old" | "new", line: number | null) =>
            fileLink(
              side,
              side === "old" ? (file.oldPath ?? file.path) : file.path,
              line,
              commitHash,
            )
        : undefined,
    [fileLink, file.path, file.oldPath, commitHash],
  );
  const openLine = useCallback(
    (target: CommentTarget) => {
      const url = lineLink?.(
        target.side === "BEFORE" ? "old" : "new",
        target.lineNumber,
      );
      if (url) {
        window.open(url, "_blank", "noopener");
      }
    },
    [lineLink],
  );
  const [expanded, setExpanded] = useState(true);
  const toggle = () => setExpanded((value) => !value);
  const fileTarget = {
    commitHash: commitKey,
    filePath: file.path,
    lineNumber: null,
    side: "AFTER",
  } satisfies CommentTarget;

  const fileThreads = useMemo(
    () =>
      comments.threads.filter(
        (thread) =>
          thread.commitHash === commitKey && thread.filePath === file.path,
      ),
    [comments.threads, commitKey, file.path],
  );
  const lineThreads = useMemo(
    () => fileThreads.filter((thread) => thread.lineNumber !== null),
    [fileThreads],
  );
  const threadsForTarget = useCallback(
    (target: CommentTarget) =>
      lineThreads.filter((thread) => sameTarget(thread, target)),
    [lineThreads],
  );
  const { target } = comments;
  const composerKey =
    target?.commitHash === commitKey &&
    target.filePath === file.path &&
    target.lineNumber !== null
      ? targetKey(target)
      : null;

  return (
    <div className="card mb-3" id={diffAnchorId(fileTarget)}>
      <div
        aria-expanded={expanded}
        className="card-header py-1 d-flex align-items-center justify-content-between gap-3 diff-file-header"
        role="button"
        tabIndex={0}
        onClick={toggle}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            toggle();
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
          {!expanded && fileThreads.length ? (
            <span
              className="badge review-meta-badge ms-2"
              title={t("fileComments")}
            >
              <i className="bi bi-chat-left-text me-1" aria-hidden="true" />
              {fileThreads.length}
            </span>
          ) : null}
          {file.oldPath ? (
            <span className="d-block small text-secondary">{file.oldPath}</span>
          ) : null}
        </div>
        <button
          className="btn btn-sm border-0 p-1"
          type="button"
          title={t("commentFile")}
          aria-label={t("commentFile")}
          onClick={(event) => {
            event.stopPropagation();
            comments.toggleComment(fileTarget);
          }}
          onKeyDown={(event) => event.stopPropagation()}
        >
          <i className="bi bi-chat-left-text" aria-hidden="true" />
        </button>
      </div>
      {target && sameTarget(target, fileTarget)
        ? comments.renderComposer()
        : null}
      {expanded ? (
        <>
          {comments.renderThreads(
            fileThreads.filter((thread) => thread.lineNumber === null),
          )}
          <DiffFileLines
            patch={file.patch}
            path={file.path}
            oldPath={file.oldPath}
            language={languageForPath(file.path)}
            commitHash={commitKey}
            gitwebUrl={gitwebUrl}
            threadsForTarget={threadsForTarget}
            lineThreads={lineThreads}
            composerKey={composerKey}
            onToggleComment={comments.toggleComment}
            onOpenLocation={openLine}
            fileLink={lineLink}
          />
        </>
      ) : null}
    </div>
  );
}
