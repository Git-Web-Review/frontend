import { useRef, useState } from "react";
import type { SnippetFileLink } from "./snippet-links";
import { useI18n } from "../../i18n/I18nProvider";
import { useCloseMenusOnOutsideClick } from "../../utils/useCloseMenusOnOutsideClick";
import { CommitFileList } from "../review/CommitFileList";
import { CommentSlotsContext } from "../review/DiffFileLines";
import type { SnippetCommit } from "./parse-snippet";
import { SnippetFileCard } from "./SnippetFileCard";
import type { SnippetComments } from "./useSnippetComments";

const shortHash = (hash: string | null) => hash?.slice(0, 12) ?? "";

/**
 * The commits of a snippet as the review's Files tab shows them: one commit
 * at a time, picked from the same dropdown, its log, its files, its diff.
 */
export function SnippetCommits({
  commits,
  gitwebUrl,
  fileLink,
  comments,
}: {
  commits: SnippetCommit[];
  gitwebUrl: string;
  fileLink: SnippetFileLink | null;
  comments: SnippetComments;
}) {
  const { t } = useI18n();
  /** What comments point at: the hash, else the commit's place. */
  const commitKey = (item: SnippetCommit, index: number) =>
    item.hash ?? `#${index}`;
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(
      0,
      commits.findIndex(
        (item, index) => commitKey(item, index) === comments.draftCommitKey,
      ),
    ),
  );
  const [navOpen, setNavOpen] = useState(false);
  const navRef = useRef<HTMLDivElement | null>(null);
  useCloseMenusOnOutsideClick(navOpen, [
    { ref: navRef, close: () => setNavOpen(false) },
  ]);
  const commit = commits[activeIndex] ?? commits[0];

  if (!commit) {
    return (
      <div className="empty-state border rounded">{t("snippetNoDiff")}</div>
    );
  }

  const threadCount = (item: SnippetCommit, index: number) =>
    comments.threads.filter(
      (thread) => thread.commitHash === commitKey(item, index),
    ).length;

  const commitLabel = (item: SnippetCommit, index: number) => (
    <>
      <span className="badge review-meta-badge flex-shrink-0">
        {index + 1}/{commits.length}
      </span>
      {item.hash ? (
        <span className="font-monospace small flex-shrink-0">
          {shortHash(item.hash)}
        </span>
      ) : null}
      <span className="text-truncate flex-grow-1 text-start">
        {item.subject ?? t("snippetUntitledCommit")}
      </span>
      {threadCount(item, index) ? (
        <span
          className="badge review-meta-badge flex-shrink-0"
          title={t("fileComments")}
        >
          <i className="bi bi-chat-left-text me-1" aria-hidden="true" />
          {threadCount(item, index)}
        </span>
      ) : null}
      <span className="badge review-meta-badge flex-shrink-0">
        <i className="bi bi-file-diff me-1" aria-hidden="true" />
        {item.files.length}
      </span>
    </>
  );

  return (
    <>
      {commits.length > 1 ? (
        <div className="review-commit-nav d-flex align-items-center gap-2 mb-3">
          <div
            className="dropdown position-relative flex-grow-1 min-w-0"
            ref={navRef}
          >
            <button
              aria-expanded={navOpen}
              className="btn btn-outline-secondary w-100 d-flex align-items-center gap-2 review-commit-nav-toggle"
              type="button"
              onClick={() => setNavOpen((open) => !open)}
            >
              {commitLabel(commit, activeIndex)}
              <i
                className={`bi ${navOpen ? "bi-chevron-up" : "bi-chevron-down"} flex-shrink-0`}
                aria-hidden="true"
              />
            </button>
            {navOpen ? (
              <div className="dropdown-menu show w-100 review-commit-nav-menu">
                {commits.map((item, index) => (
                  <button
                    className={`dropdown-item d-flex align-items-center gap-2 review-commit-nav-item${
                      index === activeIndex ? " active" : ""
                    }`}
                    key={index}
                    type="button"
                    onClick={() => {
                      setActiveIndex(index);
                      setNavOpen(false);
                      window.scrollTo({ top: 0 });
                    }}
                  >
                    {commitLabel(item, index)}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <div className="btn-group flex-shrink-0">
            <button
              className="btn btn-outline-secondary"
              type="button"
              title={t("snippetPreviousCommit")}
              aria-label={t("snippetPreviousCommit")}
              disabled={activeIndex === 0}
              onClick={() => setActiveIndex(activeIndex - 1)}
            >
              <i className="bi bi-chevron-left" aria-hidden="true" />
            </button>
            <button
              className="btn btn-outline-secondary"
              type="button"
              title={t("snippetNextCommit")}
              aria-label={t("snippetNextCommit")}
              disabled={activeIndex === commits.length - 1}
              onClick={() => setActiveIndex(activeIndex + 1)}
            >
              <i className="bi bi-chevron-right" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
      <div className="card mb-3">
        {commits.length === 1 && commit.subject ? (
          <div className="card-header d-flex flex-wrap align-items-center gap-2">
            <span className="fw-semibold text-break">{commit.subject}</span>
            <span className="font-monospace small text-secondary">
              {shortHash(commit.hash)}
            </span>
          </div>
        ) : null}
        {commit.header ? (
          <details className="review-log-card" open>
            <summary className="card-header fw-semibold">
              <span className="d-inline-flex align-items-center gap-2">
                {t("gitwebLog")}
                <i
                  className="bi bi-chevron-down review-log-chevron"
                  aria-hidden="true"
                />
              </span>
            </summary>
            <pre className="card-body mb-0 review-log-body">
              {commit.header}
            </pre>
          </details>
        ) : null}
        <CommitFileList
          commitHash={commit.hash ?? ""}
          files={commit.files}
          gitwebUrl={gitwebUrl}
        />
      </div>
      <CommentSlotsContext.Provider
        value={{
          renderComposer: comments.renderComposer,
          renderThreads: comments.renderThreads,
        }}
      >
        <div className={fileLink ? undefined : "snippet-view"}>
          {commit.files.map((file, index) => (
            <SnippetFileCard
              key={`${activeIndex}:${index}:${file.path}`}
              file={file}
              gitwebUrl={gitwebUrl}
              commitKey={commitKey(commit, activeIndex)}
              commitHash={commit.hash}
              fileLink={fileLink}
              comments={comments}
            />
          ))}
        </div>
      </CommentSlotsContext.Provider>
    </>
  );
}
