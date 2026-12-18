import { useState } from "react";
import type { ReviewDiffFile } from "../../types/api";
import { DiffFileLines } from "../review/DiffFileLines";
import { languageForPath } from "../review/diff-highlight";
import type { ReviewCommentThread } from "../review/review-utils";

const noThreads: ReviewCommentThread[] = [];
const noThreadsFor = () => noThreads;
const ignore = () => {};

/** One file of a snapshot: the review diff viewer, without comments. */
export function SnapshotFileCard({
  file,
  gitwebUrl,
  commitHash,
}: {
  file: ReviewDiffFile;
  gitwebUrl: string;
  commitHash: string;
}) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="card mb-3">
      <button
        aria-expanded={expanded}
        className="card-header py-1 text-start border-0 diff-file-header"
        type="button"
        onClick={() => setExpanded((value) => !value)}
      >
        <i
          className={`bi ${expanded ? "bi-chevron-down" : "bi-chevron-right"} me-2`}
          aria-hidden="true"
        />
        <span className="fw-semibold">{file.path}</span>
        <span className="badge text-bg-secondary ms-2">{file.status}</span>
        <span className="badge text-bg-success ms-2">+{file.additions}</span>
        <span className="badge text-bg-danger ms-1">-{file.deletions}</span>
        {file.oldPath ? (
          <span className="d-block small text-secondary">{file.oldPath}</span>
        ) : null}
      </button>
      {expanded ? (
        <DiffFileLines
          patch={file.patch}
          path={file.path}
          oldPath={file.oldPath}
          language={languageForPath(file.path)}
          commitHash={commitHash}
          gitwebUrl={gitwebUrl}
          threadsForTarget={noThreadsFor}
          lineThreads={noThreads}
          composerKey={null}
          onToggleComment={ignore}
          onOpenLocation={ignore}
        />
      ) : null}
    </div>
  );
}
