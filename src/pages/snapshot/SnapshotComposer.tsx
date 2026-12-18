import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useI18n } from "../../i18n/I18nProvider";
import { parseSnapshot, snapshotTitle } from "./parse-snapshot";

const isLink = (text: string) => /^(?:https?|git):\/\/\S+$/i.test(text);

/**
 * The paste box: says what it recognized as the user types, so a wrong paste
 * is caught before anything is saved.
 */
export function SnapshotComposer({
  creating,
  onCreate,
}: {
  creating: boolean;
  onCreate: (body: { gitwebUrl?: string; content?: string; title?: string }) => void;
}) {
  const { t } = useI18n();
  // The dashboard's Snapshot button passes the link typed there.
  const [searchParams] = useSearchParams();
  const [input, setInput] = useState(() => searchParams.get("url") ?? "");
  const text = input.trim();
  const link = isLink(text);
  const commits = useMemo(
    () => (text && !link ? parseSnapshot(text) : []),
    [text, link],
  );
  const fileCount = commits.reduce((sum, commit) => sum + commit.files.length, 0);
  const commitCount = commits.filter((commit) => commit.hash).length;
  const valid = link || fileCount > 0;

  const submit = () => {
    if (!valid || creating) {
      return;
    }
    onCreate(
      link
        ? { gitwebUrl: text }
        : { content: input, title: snapshotTitle(commits) },
    );
  };

  const detection = !text
    ? { icon: "bi-info-circle", className: "text-secondary", label: t("snapshotInputHint") }
    : link
      ? { icon: "bi-link-45deg", className: "text-primary", label: t("snapshotDetectedLink") }
      : fileCount
        ? {
            icon: "bi-file-diff",
            className: "text-success",
            label: commitCount
              ? t("snapshotDetectedCommits", {
                  commits: String(commitCount),
                  files: String(fileCount),
                })
              : t("snapshotDetectedFiles", { files: String(fileCount) }),
          }
        : { icon: "bi-exclamation-triangle", className: "text-danger", label: t("snapshotNoDiff") };

  return (
    <div className="card dashboard-create-card">
      <div className="card-header">
        <h3 className="card-title">{t("snapshotNew")}</h3>
      </div>
      <div className="card-body">
        <label className="form-label" htmlFor="snapshot-input">
          {t("snapshotInput")}
        </label>
        <textarea
          className="form-control font-monospace snapshot-input"
          id="snapshot-input"
          rows={link ? 2 : 8}
          spellCheck={false}
          value={input}
          placeholder={t("snapshotPlaceholder")}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              submit();
            }
          }}
        />
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mt-3">
          <div className={`small d-inline-flex align-items-center gap-2 ${detection.className}`}>
            <i className={`bi ${detection.icon}`} aria-hidden="true" />
            <span aria-live="polite">{detection.label}</span>
          </div>
          <button
            className="btn btn-primary d-inline-flex align-items-center gap-2"
            type="button"
            disabled={!valid || creating}
            title={t("snapshotCreateShortcut")}
            onClick={submit}
          >
            {creating ? (
              <span className="spinner-border spinner-border-sm" />
            ) : (
              <i className="bi bi-share" aria-hidden="true" />
            )}
            {t("snapshotCreate")}
          </button>
        </div>
        <div className="small text-secondary mt-3 d-flex align-items-start gap-2">
          <i className="bi bi-clock-history" aria-hidden="true" />
          <span>{t("snapshotRetention")}</span>
        </div>
      </div>
    </div>
  );
}
