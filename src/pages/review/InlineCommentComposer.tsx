import { useState, type ReactNode } from "react";
import { useI18n } from "../../i18n/I18nProvider";
import { MentionTextarea } from "./MentionTextarea";

/** The comment being written, or its rendered markdown: one at a time. */
export function InlineCommentComposer({
  draft,
  saving,
  labels,
  renderMarkdown,
  onDraftChange,
  onCancel,
  onSubmit,
}: {
  /** Owned by the page, so leaving it can warn about an unposted comment. */
  draft: string;
  saving: boolean;
  labels: {
    placeholder: string;
    cancel: string;
    submit: string;
    previewEmpty: string;
  };
  renderMarkdown: (value: string) => ReactNode;
  onDraftChange: (value: string) => void;
  onCancel: () => void;
  onSubmit: (message: string) => void;
}) {
  const { t } = useI18n();
  const [previewing, setPreviewing] = useState(false);

  return (
    <div className="diff-inline-comment-panel">
      <div className="diff-inline-comment-editor">
        {previewing ? (
          <div className="diff-inline-comment-preview markdown-body">
            {draft.trim() ? renderMarkdown(draft) : labels.previewEmpty}
          </div>
        ) : (
          <MentionTextarea
            className="form-control"
            rows={4}
            value={draft}
            onChange={onDraftChange}
            placeholder={labels.placeholder}
          />
        )}
        <div className="diff-inline-comment-actions">
          <button
            aria-pressed={previewing}
            className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1 me-auto"
            type="button"
            title={t(previewing ? "commentEdit" : "commentPreview")}
            onClick={() => setPreviewing((value) => !value)}
          >
            <i
              className={`bi ${previewing ? "bi-pencil" : "bi-eye"}`}
              aria-hidden="true"
            />
            {t(previewing ? "commentEdit" : "commentPreview")}
          </button>
          <button
            className="btn btn-outline-secondary btn-sm"
            type="button"
            onClick={onCancel}
          >
            {labels.cancel}
          </button>
          <button
            className="btn btn-primary btn-sm"
            type="button"
            disabled={!draft.trim() || saving}
            onClick={() => onSubmit(draft.trim())}
          >
            {labels.submit}
          </button>
        </div>
      </div>
    </div>
  );
}
