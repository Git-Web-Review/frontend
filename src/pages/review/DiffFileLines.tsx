import {
  createContext,
  memo,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { useI18n } from "../../i18n/I18nProvider";
import { diffAnchorId, targetKey } from "./comment-threads";
import { diffLineClass, highlightedCode } from "./diff-line-highlight";
import { changedRanges, type ChangedRange } from "./diff-word-highlight";
import { diffMetaLink, gitwebBlobUrl } from "./gitweb-links";
import {
  diffBlobHashes,
  diffRenderRows,
  type CommentTarget,
  type DiffBlobHashes,
  type DiffRenderRow,
  type ReviewCommentThread,
} from "./review-utils";

/**
 * The comment renderers of the page. Read from a context, so only the lines
 * holding a composer or threads re-render when comment state changes, not the
 * thousands of lines of a large diff.
 */
export const CommentSlotsContext = createContext<{
  renderComposer: () => ReactNode;
  renderThreads: (threads: ReviewCommentThread[]) => ReactNode;
}>({ renderComposer: () => null, renderThreads: () => null });

/** A callback that keeps its identity while always calling the latest `fn`. */
export function useStableCallback<Args extends unknown[]>(
  fn: (...args: Args) => void,
) {
  const ref = useRef(fn);
  useLayoutEffect(() => {
    ref.current = fn;
  });
  return useCallback((...args: Args) => ref.current(...args), []);
}

type FileLocation = { path: string; oldPath: string | null | undefined };

const blobUrls = (
  gitwebUrl: string,
  file: FileLocation,
  hashes: DiffBlobHashes,
  commitHash: string,
) => ({
  oldUrl: gitwebBlobUrl(gitwebUrl, file.oldPath ?? file.path, hashes.oldHash),
  newUrl: gitwebBlobUrl(gitwebUrl, file.path, hashes.newHash, commitHash),
});

const renderDiffMetaLine = (
  line: string,
  oldUrl: string | null,
  newUrl: string | null,
): ReactNode | null => {
  const gitMatch = line.match(/^diff --git a\/(.+) b\/(.+)$/);
  if (gitMatch) {
    return (
      <>
        {"diff --git "}
        {diffMetaLink(oldUrl, `a/${gitMatch[1]}`)}{" "}
        {diffMetaLink(newUrl, `b/${gitMatch[2]}`)}
      </>
    );
  }

  if (line.startsWith("--- ")) {
    return diffMetaLink(oldUrl, line, "diff-meta-old");
  }

  if (line.startsWith("+++ ")) {
    return diffMetaLink(newUrl, line, "diff-meta-new");
  }

  return null;
};

const renderHunkHeaderContent = (
  line: string,
  oldUrl: string | null,
  newUrl: string | null,
): ReactNode => {
  const match = line.match(/^@@ -(\d+)((?:,\d+)?) \+(\d+)((?:,\d+)?) @@(.*)$/);
  if (!match) {
    return line;
  }

  const [, oldStart, oldCount, newStart, newCount, rest] = match;
  return (
    <>
      {"@@ "}
      {diffMetaLink(
        oldUrl ? `${oldUrl}#l${oldStart}` : null,
        `-${oldStart}${oldCount}`,
      )}{" "}
      {diffMetaLink(
        newUrl ? `${newUrl}#l${newStart}` : null,
        `+${newStart}${newCount}`,
      )}
      {" @@"}
      {rest}
    </>
  );
};

function LineComments({
  threads,
  composerOpen,
}: {
  threads: ReviewCommentThread[];
  composerOpen: boolean;
}) {
  const { renderComposer, renderThreads } = useContext(CommentSlotsContext);
  return (
    <>
      {composerOpen ? renderComposer() : null}
      {renderThreads(threads)}
    </>
  );
}

const DiffLine = memo(function DiffLine({
  row,
  language,
  wordRange,
  commitHash,
  filePath,
  threads,
  composerOpen,
  commentLineLabel,
  lineLinkLabel,
  onToggleComment,
  onOpenLocation,
}: {
  row: Extract<DiffRenderRow, { kind: "line" }>;
  language: string | null;
  wordRange: ChangedRange | undefined;
  commitHash: string;
  filePath: string;
  threads: ReviewCommentThread[];
  composerOpen: boolean;
  commentLineLabel: string;
  lineLinkLabel: string;
  onToggleComment: (target: CommentTarget) => void;
  onOpenLocation: (target: CommentTarget) => void;
}) {
  const lineTarget = {
    commitHash,
    filePath,
    lineNumber: row.lineNumber,
    side: row.side,
  } satisfies CommentTarget;

  return (
    <div className="diff-line-block" id={diffAnchorId(lineTarget)}>
      <div className={`diff-line ${diffLineClass(row.text)}`}>
        <button
          className="diff-comment-button"
          type="button"
          title={commentLineLabel}
          onClick={() => onToggleComment(lineTarget)}
        >
          <i className="bi bi-plus" aria-hidden="true" />
        </button>
        <button
          className="diff-line-number diff-line-number-link"
          type="button"
          title={lineLinkLabel}
          onClick={() => onOpenLocation(lineTarget)}
        >
          {row.lineNumber ?? ""}
        </button>
        <code
          className="diff-line-code hljs"
          dangerouslySetInnerHTML={highlightedCode(row.text, language, wordRange)}
        />
      </div>
      {composerOpen || threads.length ? (
        <LineComments threads={threads} composerOpen={composerOpen} />
      ) : null}
    </div>
  );
});

/**
 * The lines of a file diff. Memoized on plain values and stable callbacks:
 * a page re-render (a click on +, a posted comment) skips every file whose
 * lines and threads did not change.
 */
export const DiffFileLines = memo(function DiffFileLines({
  patch,
  path,
  oldPath,
  language,
  commitHash,
  gitwebUrl,
  threadsForTarget,
  composerKey,
  onToggleComment,
  onOpenLocation,
}: {
  patch: string;
  path: string;
  oldPath: string | null | undefined;
  language: string | null;
  commitHash: string;
  gitwebUrl: string;
  threadsForTarget: (target: CommentTarget) => ReviewCommentThread[];
  /** Key of the line whose composer is open in this file, if any. */
  composerKey: string | null;
  onToggleComment: (target: CommentTarget) => void;
  onOpenLocation: (target: CommentTarget) => void;
}) {
  const { t } = useI18n();
  const rows = useMemo(() => diffRenderRows(patch), [patch]);
  const wordRanges = useMemo(() => changedRanges(rows), [rows]);
  const { oldUrl, newUrl } = useMemo(
    () =>
      blobUrls(gitwebUrl, { path, oldPath }, diffBlobHashes(patch), commitHash),
    [gitwebUrl, path, oldPath, patch, commitHash],
  );

  return (
    <div className="diff-viewer">
      {rows.map((row, index) => {
        if (row.kind === "hunk") {
          return (
            <div className="diff-line-block" key={row.key}>
              <div className="diff-hunk-header">
                {renderHunkHeaderContent(row.text, oldUrl, newUrl)}
              </div>
            </div>
          );
        }

        if (row.lineNumber === null) {
          const metaContent = renderDiffMetaLine(row.text, oldUrl, newUrl);
          // "\ No newline at end of file" takes the color of the line it marks.
          const metaKind = row.text.startsWith("\\")
            ? diffLineClass(rows[index - 1]?.text ?? "")
            : "diff-line-context";
          return (
            <div className="diff-line-block" key={row.key}>
              <div className={`diff-line ${metaKind} diff-meta-line`}>
                <code
                  className="diff-line-code hljs"
                  {...(metaContent
                    ? {}
                    : {
                        dangerouslySetInnerHTML: highlightedCode(
                          row.text,
                          language,
                        ),
                      })}
                >
                  {metaContent}
                </code>
              </div>
            </div>
          );
        }

        const lineTarget = {
          commitHash,
          filePath: path,
          lineNumber: row.lineNumber,
          side: row.side,
        } satisfies CommentTarget;
        return (
          <DiffLine
            key={row.key}
            row={row}
            language={language}
            wordRange={wordRanges.get(row.key)}
            commitHash={commitHash}
            filePath={path}
            threads={threadsForTarget(lineTarget)}
            composerOpen={composerKey === targetKey(lineTarget)}
            commentLineLabel={t("commentLine")}
            lineLinkLabel={t("lineLink")}
            onToggleComment={onToggleComment}
            onOpenLocation={onOpenLocation}
          />
        );
      })}
    </div>
  );
});
