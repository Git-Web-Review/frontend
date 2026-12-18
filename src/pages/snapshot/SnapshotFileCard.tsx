import { useState } from "react";
import type { ReviewDiffFile } from "../../types/api";
import { DiffFileLines } from "../review/DiffFileLines";
import { languageForPath } from "../review/diff-highlight";
import type { ReviewCommentThread } from "../review/review-utils";

const noThreads: ReviewCommentThread[] = [];
const noThreadsFor = () => noThreads;
const ignore = () => {};

/** One file of a snapshot: the review's diff card, read-only. */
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
  const toggle = () => setExpanded((value) => !value);

  return (
    <div className="card mb-3">
      <div
        aria-expanded={expanded}
        className="card-header py-1 d-flex align-items-center gap-3 diff-file-header"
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
          {file.oldPath ? (
            <span className="d-block small text-secondary">{file.oldPath}</span>
          ) : null}
        </div>
      </div>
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
