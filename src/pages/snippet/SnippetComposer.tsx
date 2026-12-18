import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useI18n } from "../../i18n/I18nProvider";
import type { SnippetCreateBody } from "./useSnippetActions";
import { parseSnippet, snippetTitle } from "./parse-snippet";

const isLink = (text: string) => /^(?:https?|git):\/\/\S+$/i.test(text);

/**
 * The paste box: says what it recognized as the user types, so a wrong paste
 * is caught before anything is saved.
 */
export function SnippetComposer({
  creating,
  onCreate,
}: {
  creating: boolean;
  onCreate: (body: SnippetCreateBody) => void;
}) {
  const { t } = useI18n();
  // The dashboard's Snippet button passes the link typed there.
  const [searchParams] = useSearchParams();
  const [input, setInput] = useState(() => searchParams.get("url") ?? "");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [repository, setRepository] = useState("");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const text = input.trim();
  const link = isLink(text);
  const commits = useMemo(
    () => (text && !link ? parseSnippet(text) : []),
    [text, link],
  );
  const fileCount = commits.reduce(
    (sum, commit) => sum + commit.files.length,
    0,
  );
  const commitCount = commits.filter((commit) => commit.hash).length;
  const valid = link || fileCount > 0;

  const submit = () => {
    if (!valid || creating) {
      return;
    }
    onCreate({
      ...(link
        ? { gitwebUrl: text }
        : { content: input, title: snippetTitle(commits) }),
      name,
      description,
      repository,
    });
  };

  const detection = !text
    ? {
        icon: "bi-info-circle",
        className: "text-secondary",
        label: t("snippetInputHint"),
      }
    : link
      ? {
          icon: "bi-link-45deg",
          className: "text-primary",
          label: t("snippetDetectedLink"),
        }
      : fileCount
        ? {
            icon: "bi-file-diff",
            className: "text-success",
            label: commitCount
              ? t("snippetDetectedCommits", {
                  commits: String(commitCount),
                  files: String(fileCount),
                })
              : t("snippetDetectedFiles", { files: String(fileCount) }),
          }
        : {
            icon: "bi-exclamation-triangle",
            className: "text-danger",
            label: t("snippetNoDiff"),
          };

  return (
    <div className="card dashboard-create-card">
      <div className="card-header">
        <h3 className="card-title">{t("snippetNew")}</h3>
      </div>
      <div className="card-body">
        <button
          className="btn btn-link btn-sm px-0 mb-2 d-flex align-items-center gap-1"
          type="button"
          aria-expanded={detailsOpen}
          onClick={() => setDetailsOpen((open) => !open)}
        >
          <i
            className={`bi ${detailsOpen ? "bi-dash-lg" : "bi-plus-lg"}`}
            aria-hidden="true"
          />
          {t("snippetDetails")}
        </button>
        {detailsOpen ? (
          <div className="mb-3">
            <label className="form-label" htmlFor="snippet-name">
              {t("snippetName")}
            </label>
            <input
              className="form-control mb-2"
              id="snippet-name"
              maxLength={300}
              value={name}
              placeholder={t("snippetNamePlaceholder")}
              onChange={(event) => setName(event.target.value)}
            />
            <label className="form-label" htmlFor="snippet-description">
              {t("snippetDescription")}
            </label>
            <textarea
              className="form-control"
              id="snippet-description"
              rows={3}
              maxLength={20000}
              value={description}
              placeholder={t("snippetDescriptionPlaceholder")}
              onChange={(event) => setDescription(event.target.value)}
            />
            <label className="form-label mt-2" htmlFor="snippet-repository">
              {t("snippetRepository")}
            </label>
            <input
              className="form-control font-monospace"
              id="snippet-repository"
              maxLength={300}
              value={repository}
              placeholder={t("snippetRepositoryPlaceholder")}
              onChange={(event) => setRepository(event.target.value)}
            />
          </div>
        ) : null}
        <label className="form-label" htmlFor="snippet-input">
          {t("snippetInput")}
        </label>
        <textarea
          className="form-control font-monospace snippet-input"
          id="snippet-input"
          rows={link ? 2 : 8}
          spellCheck={false}
          value={input}
          placeholder={t("snippetPlaceholder")}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              submit();
            }
          }}
        />
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mt-3">
          <div
            className={`small d-inline-flex align-items-center gap-2 ${detection.className}`}
          >
            <i className={`bi ${detection.icon}`} aria-hidden="true" />
            <span aria-live="polite">{detection.label}</span>
          </div>
          <button
            className="btn btn-primary d-inline-flex align-items-center gap-2"
            type="button"
            disabled={!valid || creating}
            title={t("snippetCreateShortcut")}
            onClick={submit}
          >
            {creating ? (
              <span className="spinner-border spinner-border-sm" />
            ) : (
              <i className="bi bi-share" aria-hidden="true" />
            )}
            {t("snippetCreate")}
          </button>
        </div>
        <div className="small text-secondary mt-3 d-flex align-items-start gap-2">
          <i className="bi bi-clock-history" aria-hidden="true" />
          <span>{t("snippetRetention")}</span>
        </div>
      </div>
    </div>
  );
}
