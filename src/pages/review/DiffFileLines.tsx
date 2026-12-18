import {
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useSearchParams } from "react-router-dom";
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

/** Height of a diff line, to keep room for the lines not rendered yet. */
export const estimatedLineHeightPx = 21;

/** Lines per block of a file diff, each block rendered when near the screen. */
const blockSize = 200;

/**
 * `children` rendered once the block nears the screen (and kept), an empty
 * box of `height` until then. `eager` renders it at once.
 */
export function LazyBlock({
  eager,
  height,
  children,
}: {
  eager: boolean;
  height: number;
  children: () => ReactNode;
}) {
  const [nearScreen, setNearScreen] = useState(false);
  const placeholderRef = useRef<HTMLDivElement>(null);
  const shown = eager || nearScreen;
  useEffect(() => {
    const placeholder = placeholderRef.current;
    if (shown || !placeholder) {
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
  }, [shown]);

  return shown ? children() : <div ref={placeholderRef} style={{ height }} />;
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

/** Where a line of either side opens; `null` leaves it plain text. */
export type DiffLineLink = (side: "old" | "new", line: number | null) => string | null;

const renderHunkHeaderContent = (
  line: string,
  lineLink: DiffLineLink,
): ReactNode => {
  const match = line.match(/^@@ -(\d+)((?:,\d+)?) \+(\d+)((?:,\d+)?) @@(.*)$/);
  if (!match) {
    return line;
  }

  const [, oldStart, oldCount, newStart, newCount, rest] = match;
  return (
    <>
      {"@@ "}
      {diffMetaLink(lineLink("old", Number(oldStart)), `-${oldStart}${oldCount}`)}{" "}
      {diffMetaLink(lineLink("new", Number(newStart)), `+${newStart}${newCount}`)}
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
          dangerouslySetInnerHTML={highlightedCode(
            row.text,
            language,
            wordRange,
          )}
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
  lineThreads,
  composerKey,
  onToggleComment,
  onOpenLocation,
  fileLink,
}: {
  patch: string;
  path: string;
  oldPath: string | null | undefined;
  language: string | null;
  commitHash: string;
  gitwebUrl: string;
  threadsForTarget: (target: CommentTarget) => ReviewCommentThread[];
  /** Every line thread of the file, to show those off its diff. */
  lineThreads: ReviewCommentThread[];
  /** Key of the line whose composer is open in this file, if any. */
  composerKey: string | null;
  onToggleComment: (target: CommentTarget) => void;
  onOpenLocation: (target: CommentTarget) => void;
  /** Replaces the git-web links (a snippet's link rule). */
  fileLink?: DiffLineLink;
}) {
  const { t } = useI18n();
  const rows = useMemo(() => diffRenderRows(patch), [patch]);
  const wordRanges = useMemo(() => changedRanges(rows), [rows]);
  const { oldUrl, newUrl, lineLink } = useMemo(() => {
    if (fileLink) {
      return {
        oldUrl: fileLink("old", null),
        newUrl: fileLink("new", null),
        lineLink: fileLink,
      };
    }
    const urls = blobUrls(
      gitwebUrl,
      { path, oldPath },
      diffBlobHashes(patch),
      commitHash,
    );
    const lineLink: DiffLineLink = (side, line) => {
      const url = side === "old" ? urls.oldUrl : urls.newUrl;
      return url ? `${url}#l${line}` : null;
    };
    return { ...urls, lineLink };
  }, [fileLink, gitwebUrl, path, oldPath, patch, commitHash]);

  // A `?file=…&line=…` link, whose block has to exist to scroll to it.
  const [searchParams] = useSearchParams();
  const linkedLine =
    searchParams.get("file") === path ? Number(searchParams.get("line")) : null;
  const blockStarts = useMemo(
    () =>
      Array.from(
        { length: Math.ceil(rows.length / blockSize) },
        (_, block) => block * blockSize,
      ),
    [rows],
  );

  const lineTargetOf = (row: Extract<DiffRenderRow, { kind: "line" }>) =>
    ({
      commitHash,
      filePath: path,
      lineNumber: row.lineNumber,
      side: row.side,
    }) satisfies CommentTarget;

  // Blocks with comments or the open composer are rendered at once, so the
  // comment navigation finds their anchors.
  const eagerBlock = (start: number) =>
    rows
      .slice(start, start + blockSize)
      .some(
        (row) =>
          row.kind === "line" &&
          row.lineNumber !== null &&
          (row.lineNumber === linkedLine ||
            composerKey === targetKey(lineTargetOf(row)) ||
            threadsForTarget(lineTargetOf(row)).length > 0),
      );

  // Threads on a line the diff does not show anymore: listed at the top of
  // the file, with their line, rather than lost.
  const offDiffThreads = useMemo(() => {
    const shownLines = new Set(
      rows.flatMap((row) =>
        row.kind === "line" && row.lineNumber !== null
          ? [`${row.lineNumber}:${row.side}`]
          : [],
      ),
    );
    return lineThreads.filter(
      (thread) => !shownLines.has(`${thread.lineNumber}:${thread.side}`),
    );
  }, [rows, lineThreads]);

  const renderRow = (row: DiffRenderRow, index: number) => {
    if (row.kind === "hunk") {
      return (
        <div className="diff-line-block" key={row.key}>
          <div className="diff-hunk-header">
            {renderHunkHeaderContent(row.text, lineLink)}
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

    const lineTarget = lineTargetOf(row);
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
  };

  return (
    <div className="diff-viewer">
      {offDiffThreads.map((thread) => (
        <div
          className="diff-line-block"
          id={diffAnchorId(thread)}
          key={thread.commentId}
        >
          <div className="small text-secondary px-2 py-1">
            {t("commentLineOffDiff", { line: String(thread.lineNumber) })}
          </div>
          <LineComments threads={[thread]} composerOpen={false} />
        </div>
      ))}
      {blockStarts.map((start) => (
        <LazyBlock
          key={start}
          eager={eagerBlock(start)}
          height={
            Math.min(blockSize, rows.length - start) * estimatedLineHeightPx
          }
        >
          {() =>
            rows
              .slice(start, start + blockSize)
              .map((row, offset) => renderRow(row, start + offset))
          }
        </LazyBlock>
      ))}
    </div>
  );
});
