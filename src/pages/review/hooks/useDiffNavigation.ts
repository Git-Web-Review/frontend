import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import type { SetURLSearchParams } from "react-router-dom";
import type {
  ReviewComment,
  ReviewCommentSide,
  ReviewItem,
} from "../../../types/api";
import type { DraftLocation } from "../comment-drafts";
import {
  commentAnchorId,
  commentTargetCommit,
  diffAnchorId,
} from "../comment-threads";
import { highlightOncePresent } from "../highlight-element";
import type { CommentTarget, ReviewTab } from "../review-utils";
import { fileViewKey } from "./useFileViews";

const diffLocationSignature = (
  commit: string,
  file: string | null,
  line: string | null,
  side: ReviewCommentSide,
) => `${commit}:${file ?? ""}:${line ?? ""}:${side}`;

/**
 * The commit shown in the Files tab, kept in the URL as `?commit=…`, the
 * diff locations that URLs such as `?tab=files&commit=…&file=…&line=…` point
 * to, and the comment threads that `?comment=<number>` points to.
 */
export function useDiffNavigation({
  review,
  reviewComments,
  activeReviewTab,
  searchParams,
  setSearchParams,
  setExpandedFileKeys,
}: {
  review: ReviewItem | null;
  reviewComments: ReviewComment[];
  activeReviewTab: ReviewTab;
  searchParams: URLSearchParams;
  setSearchParams: SetURLSearchParams;
  setExpandedFileKeys: Dispatch<SetStateAction<Record<string, boolean>>>;
}) {
  const [activeCommitId, setActiveCommitId] = useState<string | null>(null);
  // The element to scroll to, and the tab it is on.
  const [pendingAnchor, setPendingAnchor] = useState<{
    id: string;
    tab: ReviewTab;
  } | null>(null);
  const handledDiffLocationRef = useRef<string | null>(null);
  const handledCommentRef = useRef<number | null>(null);
  // Hash of a commit shown before its `?commit=` reached the URL: router
  // navigation is async, so until then the URL still names the old commit.
  const pendingCommitHashRef = useRef<string | null>(null);

  /** Shows a commit right away, and ignores the stale URL until it updates. */
  const showCommit = (commit: { id: string; hash: string }) => {
    handledDiffLocationRef.current = diffLocationSignature(
      commit.hash,
      null,
      null,
      "AFTER",
    );
    pendingCommitHashRef.current =
      searchParams.get("commit") === commit.hash ? null : commit.hash;
    setActiveCommitId(commit.id);
  };

  const expandFile = (commitId: string, filePath: string | null) => {
    if (filePath) {
      setExpandedFileKeys((current) => ({
        ...current,
        [fileViewKey(commitId, filePath)]: true,
      }));
    }
  };

  useEffect(() => {
    if (!review) {
      return;
    }

    setActiveCommitId((current) => {
      if (current && review.commits.some((commit) => commit.id === current)) {
        return current;
      }
      const firstOpenCommit = review.commits.find(
        (commit) => commit.status !== "ACKED",
      );
      return (firstOpenCommit ?? review.commits[0])?.id ?? null;
    });
  }, [review]);

  useEffect(() => {
    if (!pendingAnchor || pendingAnchor.tab !== activeReviewTab) {
      return;
    }

    return highlightOncePresent(pendingAnchor.id, () => setPendingAnchor(null));
  }, [pendingAnchor, activeReviewTab, activeCommitId]);

  useEffect(() => {
    if (!review || activeReviewTab !== "files") {
      return;
    }

    const commitParam = searchParams.get("commit");
    if (!commitParam) {
      // Puts the shown commit in the URL, so it can be shared and so
      // back/forward return to it.
      const activeCommit = review.commits.find(
        (commit) => commit.id === activeCommitId,
      );
      if (activeCommit) {
        handledDiffLocationRef.current = diffLocationSignature(
          activeCommit.hash,
          null,
          null,
          "AFTER",
        );
        setSearchParams(
          (current) => {
            const next = new URLSearchParams(current);
            next.set("commit", activeCommit.hash);
            return next;
          },
          { replace: true },
        );
      }
      return;
    }

    if (pendingCommitHashRef.current) {
      if (pendingCommitHashRef.current !== commitParam) {
        return;
      }
      pendingCommitHashRef.current = null;
    }

    const fileParam = searchParams.get("file");
    const lineParam = searchParams.get("line");
    const sideParam: ReviewCommentSide =
      searchParams.get("side") === "BEFORE" ? "BEFORE" : "AFTER";
    const signature = diffLocationSignature(
      commitParam,
      fileParam,
      lineParam,
      sideParam,
    );
    if (handledDiffLocationRef.current === signature) {
      return;
    }

    const commit = review.commits.find(
      (currentCommit) =>
        currentCommit.hash === commitParam ||
        currentCommit.hash.startsWith(commitParam),
    );
    if (!commit) {
      return;
    }

    handledDiffLocationRef.current = signature;
    setActiveCommitId(commit.id);
    expandFile(commit.id, fileParam);
    const parsedLine = lineParam ? Number(lineParam) : Number.NaN;
    setPendingAnchor({
      id: diffAnchorId({
        commitHash: commit.hash,
        filePath: fileParam,
        lineNumber: Number.isInteger(parsedLine) ? parsedLine : null,
        side: sideParam,
      }),
      tab: "files",
    });
  }, [review, searchParams, activeReviewTab, activeCommitId]);

  useEffect(() => {
    const commentNumber = Number(searchParams.get("comment"));
    if (
      !review ||
      !Number.isInteger(commentNumber) ||
      handledCommentRef.current === commentNumber
    ) {
      return;
    }

    const comment = reviewComments.find(
      (current) => current.commentNumber === commentNumber,
    );
    if (!comment) {
      return;
    }

    handledCommentRef.current = commentNumber;
    const commit = review.commits.find(
      (current) => current.hash === comment.commitHash,
    );
    if (commit) {
      // Diff comment: show its commit and open its file in the Files tab.
      showCommit(commit);
      expandFile(commit.id, comment.filePath);
      setSearchParams(
        { tab: "files", commit: commit.hash, comment: String(commentNumber) },
        { replace: true },
      );
    } else {
      setSearchParams(
        { tab: "comments", comment: String(commentNumber) },
        { replace: true },
      );
    }
    setPendingAnchor({
      id: commentAnchorId(commentNumber),
      tab: commit ? "files" : "comments",
    });
  }, [review, reviewComments, searchParams]);

  const openDiffLocation = (target: CommentTarget) => {
    const params: Record<string, string> = { tab: "files" };
    if (target.commitHash) {
      params.commit = target.commitHash;
    }
    if (target.filePath) {
      params.file = target.filePath;
    }
    if (target.lineNumber !== null) {
      params.line = String(target.lineNumber);
    }
    if (target.side === "BEFORE") {
      params.side = "BEFORE";
    }

    handledDiffLocationRef.current = null;
    pendingCommitHashRef.current = null;
    setSearchParams(params);
  };

  /**
   * Back to a message left unposted: its tab, its commit, its file. False
   * when the page has no place for it anymore.
   */
  const showDraft = ({ target, thread, anchorId }: DraftLocation) => {
    const commits = review?.commits ?? [];
    // Threads move to a commit that replaced theirs; a composer only shows on
    // the very commit it was opened on.
    const commit = thread
      ? commentTargetCommit(commits, thread)
      : commits.find((current) => current.hash === target.commitHash);
    if (commit) {
      showCommit(commit);
      expandFile(commit.id, target.filePath);
      setSearchParams({ tab: "files", commit: commit.hash }, { replace: true });
      setPendingAnchor({ id: anchorId, tab: "files" });
    } else if (!target.commitHash && !target.filePath) {
      setSearchParams({}, { replace: true });
      setPendingAnchor({ id: anchorId, tab: "overview" });
    } else if (thread) {
      // Its file left the review: only the discussion still lists it.
      setSearchParams({ tab: "comments" }, { replace: true });
      setPendingAnchor({ id: anchorId, tab: "comments" });
    } else {
      return false;
    }
    return true;
  };

  /** Shows a commit as a new history entry, without scrolling to it. */
  const selectCommit = (commitId: string) => {
    const commit = review?.commits.find((current) => current.id === commitId);
    if (!commit) {
      return;
    }
    showCommit(commit);
    setSearchParams({ tab: "files", commit: commit.hash });
  };

  return { activeCommitId, selectCommit, openDiffLocation, showDraft };
}
