import { useRef, useState } from "react";
import { apiRequest } from "../../../api/client";
import { useAuth } from "../../../auth/AuthProvider";
import type { ReviewCommit, ReviewDiffFile } from "../../../types/api";
import { useStableCallback } from "../DiffFileLines";

/** Files per request: the paths go in the query string. */
const batchSize = 20;

/** A commit is identified by its id and hash, in case a sync rewrites it. */
const patchKey = (commit: ReviewCommit, path: string) =>
  `${commit.id}:${commit.hash}:${path}`;

/**
 * The patches of the files, left out of the review response, as GitHub
 * does: a file asks for its patch when it nears the screen, the files asking
 * at the same moment share a request, and what is loaded is kept for the
 * page.
 */
export function useCommitDiffs(
  reviewId: string,
  reportError: (error: unknown) => void,
) {
  const { idToken } = useAuth();
  const [patches, setPatches] = useState<Record<string, string>>({});
  const requestedRef = useRef(new Set<string>());
  const pendingRef = useRef(
    new Map<string, { commit: ReviewCommit; paths: string[] }>(),
  );

  const fetchPatches = async (commit: ReviewCommit, paths: string[]) => {
    if (!idToken) {
      return;
    }
    const query = paths
      .map((path) => `path=${encodeURIComponent(path)}`)
      .join("&");
    try {
      const diff = await apiRequest<{ files: ReviewDiffFile[] }>(
        `/reviews/${reviewId}/commits/${commit.id}/diff?${query}`,
        idToken,
      );
      setPatches((current) => {
        const next = { ...current };
        for (const file of diff.files) {
          next[patchKey(commit, file.path)] = file.patch;
        }
        return next;
      });
    } catch (error) {
      // Asked again the next time the file nears the screen.
      for (const path of paths) {
        requestedRef.current.delete(patchKey(commit, path));
      }
      reportError(error);
    }
  };

  /** Queues a file, its request leaves with the others of the same tick. */
  const requestPatch = useStableCallback(
    (commit: ReviewCommit, path: string) => {
      const key = patchKey(commit, path);
      if (requestedRef.current.has(key)) {
        return;
      }
      requestedRef.current.add(key);

      const pending = pendingRef.current;
      if (!pending.size) {
        window.setTimeout(() => {
          const batches = [...pending.values()];
          pending.clear();
          for (const { commit: batchCommit, paths } of batches) {
            for (let start = 0; start < paths.length; start += batchSize) {
              void fetchPatches(
                batchCommit,
                paths.slice(start, start + batchSize),
              );
            }
          }
        });
      }
      const entry = pending.get(commit.id) ?? { commit, paths: [] };
      entry.paths.push(path);
      pending.set(commit.id, entry);
    },
  );

  /** The full patch of a file, `null` until loaded. */
  const patchOf = (commit: ReviewCommit, path: string): string | null =>
    patches[patchKey(commit, path)] ?? null;

  return { requestPatch, patchOf };
}

export type CommitDiffs = ReturnType<typeof useCommitDiffs>;
