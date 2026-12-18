import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { DateTimeText } from "../../components/DateTimeText";
import { GitBranchIcon } from "../../components/GitBranchIcon";
import { useI18n } from "../../i18n/I18nProvider";
import type { SnippetSummary } from "../../types/api";
import { projectName } from "../../utils/projectName";
import { useCloseMenusOnOutsideClick } from "../../utils/useCloseMenusOnOutsideClick";

/** A row of "My snippets", laid out as a dashboard review row. */
export function SnippetListItem({
  snippet,
  deleting,
  onCopy,
  onDelete,
}: {
  snippet: SnippetSummary;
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
      <Link className="review-row" to={`/snippet/${snippet.id}`}>
        <div className="review-row-main">
          <span className="review-row-title text-break">{snippet.name ?? snippet.title}</span>
          <div className="review-row-meta">
            {snippet.gitwebUrl ? (
              <>
                {snippet.sourceProject ? (
                  <span className="review-repo-badge" title={snippet.sourceProject}>
                    <i className="bi bi-folder2-open" aria-hidden="true" />
                    <span className="review-repo-name">
                      {projectName(snippet.sourceProject)}
                    </span>
                  </span>
                ) : null}
                {snippet.sourceBranch ? (
                  <span className="badge review-meta-badge">
                    <GitBranchIcon className="me-1" />
                    <span className="font-monospace">{snippet.sourceBranch}</span>
                  </span>
                ) : null}
              </>
            ) : (
              <span className="badge review-meta-badge">
                <i className="bi bi-clipboard me-1" aria-hidden="true" />
                {t("snippetPasted")}
              </span>
            )}
          </div>
          <div className="review-row-footer">
            <DateTimeText
              className="review-row-updated"
              icon="bi-clock-history"
              label={t("snippetCreatedAt")}
              value={snippet.createdAt}
            />
          </div>
        </div>
        <div className="review-row-side">
          <DateTimeText
            className="review-row-updated"
            icon="bi-hourglass-split"
            label={t("snippetExpiresAt")}
            value={snippet.expiresAt}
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
              <i className="bi bi-share" aria-hidden="true" />
              {t("snippetCopyLink")}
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
              {t("snippetDelete")}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
