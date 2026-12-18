import type { SnapshotComment } from "../../types/api";
import type { CommentTarget, ReviewCommentThread } from "../review/review-utils";

/**
 * Snapshot messages as the review's threads, so the review's comment
 * components render them unchanged. Threads are numbered in order.
 */
export function snapshotThreads(
  snapshotId: string,
  comments: SnapshotComment[],
): ReviewCommentThread[] {
  const threads = new Map<string, ReviewCommentThread>();
  for (const comment of comments) {
    const thread =
      threads.get(comment.commentId) ??
      ({
        commentId: comment.commentId,
        commentNumber: threads.size + 1,
        reviewId: snapshotId,
        commitHash: comment.commitHash,
        filePath: comment.filePath,
        lineNumber: comment.lineNumber,
        side: comment.side,
        done: comment.done,
        doneBy: comment.doneBy,
        doneAt: comment.doneAt,
        createdAt: comment.createdAt,
        messages: [],
      } satisfies ReviewCommentThread);
    thread.messages.push({
      ...comment,
      commentNumber: thread.commentNumber,
      reviewId: snapshotId,
      mentions: [],
    });
    threads.set(comment.commentId, thread);
  }
  return [...threads.values()];
}

export const sameTarget = (left: CommentTarget, right: CommentTarget) =>
  left.commitHash === right.commitHash &&
  left.filePath === right.filePath &&
  left.lineNumber === right.lineNumber &&
  (left.lineNumber === null || left.side === right.side);
