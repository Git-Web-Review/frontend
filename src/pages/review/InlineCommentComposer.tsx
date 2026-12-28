import { useState, type ReactNode } from "react";
import { useI18n } from "../../i18n/I18nProvider";
import { composerAnchorId } from "./comment-drafts";
import { MentionTextarea } from "./MentionTextarea";

// One choice for every comment, kept in this browser.
const previewStorageKey = "comment-preview";

/** The comment being written, with its rendered markdown beside it on demand. */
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
  const [previewing, setPreviewing] = useState(
    () => localStorage.getItem(previewStorageKey) === "open",
  );
  // `draft` only follows once typing pauses; the preview tracks each keystroke.
  const [liveDraft, setLiveDraft] = useState(draft);

  const togglePreview = () => {
    setPreviewing(!previewing);
    localStorage.setItem(previewStorageKey, previewing ? "closed" : "open");
  };

  return (
    <div className="diff-inline-comment-panel" id={composerAnchorId}>
      <div className="diff-inline-comment-editor">
        <div className="diff-inline-comment-split">
          <MentionTextarea
            className="form-control"
            rows={4}
            value={draft}
            onChange={onDraftChange}
            onLiveChange={setLiveDraft}
            placeholder={labels.placeholder}
          />
          {previewing ? (
            <div className="diff-inline-comment-preview markdown-body">
              {liveDraft.trim()
                ? renderMarkdown(liveDraft)
                : labels.previewEmpty}
            </div>
          ) : null}
        </div>
        <div className="diff-inline-comment-actions">
          <button
            aria-pressed={previewing}
            className={`btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1 me-auto${
              previewing ? " active" : ""
            }`}
            type="button"
            onClick={togglePreview}
          >
            <i className="bi bi-layout-split" aria-hidden="true" />
            {t("commentPreview")}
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
