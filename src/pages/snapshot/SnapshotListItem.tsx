import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { DateTimeText } from "../../components/DateTimeText";
import { GitBranchIcon } from "../../components/GitBranchIcon";
import { useI18n } from "../../i18n/I18nProvider";
import type { SnapshotSummary } from "../../types/api";
import { projectName } from "../../utils/projectName";
import { useCloseMenusOnOutsideClick } from "../../utils/useCloseMenusOnOutsideClick";

/** A row of "My snapshots", laid out as a dashboard review row. */
export function SnapshotListItem({
  snapshot,
  deleting,
  onCopy,
  onDelete,
}: {
  snapshot: SnapshotSummary;
  deleting: boolean;
  onCopy: () => void;
  onDelete: () => void;
}) {
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  useCloseMenusOnOutsideClick(menuOpen, [
    { ref: menuRef, close: () => setMenuOpen(false) },
  ]);

  return (
    <div className="list-group-item review-list-item">
      <Link className="review-row" to={`/snapshot/${snapshot.id}`}>
        <div className="review-row-main">
          <span className="review-row-title text-break">{snapshot.title}</span>
          <div className="review-row-meta">
            {snapshot.gitwebUrl ? (
              <>
                {snapshot.sourceProject ? (
                  <span className="review-repo-badge" title={snapshot.sourceProject}>
                    <i className="bi bi-folder2-open" aria-hidden="true" />
                    <span className="review-repo-name">
                      {projectName(snapshot.sourceProject)}
                    </span>
                  </span>
                ) : null}
                {snapshot.sourceBranch ? (
                  <span className="badge review-meta-badge">
                    <GitBranchIcon className="me-1" />
                    <span className="font-monospace">{snapshot.sourceBranch}</span>
                  </span>
                ) : null}
              </>
            ) : (
              <span className="badge review-meta-badge">
                <i className="bi bi-clipboard me-1" aria-hidden="true" />
                {t("snapshotPasted")}
              </span>
            )}
          </div>
          <div className="review-row-footer">
            <DateTimeText
              className="review-row-updated"
              icon="bi-clock-history"
              label={t("snapshotCreatedAt")}
              value={snapshot.createdAt}
            />
          </div>
        </div>
        <div className="review-row-side">
          <DateTimeText
            className="review-row-updated"
            icon="bi-hourglass-split"
            label={t("snapshotExpiresAt")}
            value={snapshot.expiresAt}
          />
        </div>
      </Link>
      <div className="dropdown review-actions" ref={menuRef}>
        <button
          aria-expanded={menuOpen}
          aria-label={t("actions")}
          className="btn btn-link btn-sm review-actions-toggle"
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <i className="bi bi-three-dots" aria-hidden="true" />
        </button>
        {menuOpen ? (
          <div className="dropdown-menu dropdown-menu-end show review-actions-menu">
            <button
              className="dropdown-item d-flex align-items-center gap-2"
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onCopy();
              }}
            >
              <i className="bi bi-link-45deg" aria-hidden="true" />
              {t("snapshotCopyLink")}
            </button>
            <button
              className="dropdown-item text-danger d-flex align-items-center gap-2"
              type="button"
              disabled={deleting}
              onClick={() => {
                setMenuOpen(false);
                onDelete();
              }}
            >
              {deleting ? (
                <span className="spinner-border spinner-border-sm" />
              ) : (
                <i className="bi bi-trash" aria-hidden="true" />
              )}
              {t("snapshotDelete")}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
