import { useRef, useState } from "react";
import { apiRequest } from "../../../api/client";
import { useAuth } from "../../../auth/AuthProvider";
import type { ReviewCommit, ReviewItem } from "../../../types/api";

type DiffFiles = ReviewItem["gitDiff"]["files"];

/** A commit is identified by its id and hash, in case a sync rewrites it. */
const commitKey = (commit: ReviewCommit) => `${commit.id}:${commit.hash}`;

/**
 * The patches of the commits, left out of the review response: each one is
 * fetched the first time its commit is shown, then kept for the page.
 */
export function useCommitDiffs(
  reviewId: string,
  reportError: (error: unknown) => void,
) {
  const { idToken } = useAuth();
  const [diffs, setDiffs] = useState<Record<string, DiffFiles>>({});
  const requestedRef = useRef(new Set<string>());

  const load = (commit: ReviewCommit) => {
    const key = commitKey(commit);
    if (!idToken || requestedRef.current.has(key)) {
      return;
    }

    requestedRef.current.add(key);
    apiRequest<{ files: DiffFiles }>(
      `/reviews/${reviewId}/commits/${commit.id}/diff`,
      idToken,
    ).then(
      (diff) => setDiffs((current) => ({ ...current, [key]: diff.files })),
      (error: unknown) => {
        // Asked again the next time the commit is shown.
        requestedRef.current.delete(key);
        reportError(error);
      },
    );
  };

  /** The files of a commit with their patches, `null` until loaded. */
  const filesOf = (commit: ReviewCommit): DiffFiles | null =>
    diffs[commitKey(commit)] ?? null;

  return { load, filesOf };
}

export type CommitDiffs = ReturnType<typeof useCommitDiffs>;
