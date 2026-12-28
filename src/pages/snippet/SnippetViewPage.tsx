import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ApiClientError, apiRequest } from "../../api/client";
import { useAuth } from "../../auth/AuthProvider";
import { DateTimeText } from "../../components/DateTimeText";
import { useI18n } from "../../i18n/I18nProvider";
import type { CommitLogLinkRule, Snippet } from "../../types/api";
import { snippetFileLink } from "./snippet-links";
import { clearCommentDrafts } from "../review/comment-drafts";
import { errorText, userLabel } from "../review/review-display";
import { parseSnippet } from "./parse-snippet";
import { SnippetViewSkeleton } from "./SnippetViewSkeleton";
import { SnippetCommits } from "./SnippetCommits";
import { useSnippetActions } from "./useSnippetActions";
import { useSnippetComments } from "./useSnippetComments";

const isBrowsable = (url: string | null): url is string =>
  !!url && /^https?:\/\//i.test(url);

/** A shared snippet, read as a review's Files tab, with comment threads. */
export function SnippetViewPage() {
  const { snippetId = "" } = useParams<{ snippetId: string }>();
  const { idToken, currentUser } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const actions = useSnippetActions();
  const [snippet, setSnippet] = useState<Snippet | null>(null);
  const [error, setError] = useState<{
    notFound: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!idToken) {
      return;
    }
    setSnippet(null);
    setError(null);
    apiRequest<Snippet>(`/snippets/${snippetId}`, idToken)
      .then(setSnippet)
      .catch((loadError: unknown) =>
        setError({
          notFound:
            loadError instanceof ApiClientError &&
            (loadError.status === 404 || loadError.status === 400),
          message: errorText(loadError, t),
        }),
      );
  }, [idToken, snippetId]);

  const [linkRules, setLinkRules] = useState<CommitLogLinkRule[]>([]);
  useEffect(() => {
    if (idToken) {
      apiRequest<CommitLogLinkRule[]>("/snippet-link-rules", idToken)
        .then(setLinkRules)
        .catch(() => setLinkRules([]));
    }
  }, [idToken]);
  const fileLink = useMemo(
    () => snippetFileLink(linkRules, snippet?.repository ?? null),
    [linkRules, snippet?.repository],
  );

  const comments = useSnippetComments(snippetId, snippet?.owner.id ?? "");
  const commits = useMemo(
    () => (snippet ? parseSnippet(snippet.content) : []),
    [snippet],
  );

  if (error) {
    return (
      <div className="card">
        <div className="empty-state">
          <i
            className="bi bi-hourglass-bottom fs-3 d-block mb-2"
            aria-hidden="true"
          />
          <p className="mb-3">
            {error.notFound ? t("snippetNotFound") : error.message}
          </p>
          <Link className="btn btn-outline-secondary" to="/snippet">
            {t("snippetBack")}
          </Link>
        </div>
      </div>
    );
  }

  if (!snippet || !comments.loaded) {
    return <SnippetViewSkeleton />;
  }

  const files = commits.flatMap((commit) => commit.files);
  const additions = files.reduce((sum, file) => sum + file.additions, 0);
  const deletions = files.reduce((sum, file) => sum + file.deletions, 0);
  const canDelete =
    currentUser?.id === snippet.owner.id || currentUser?.role === "ADMIN";

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
        <Link
          className="btn btn-link px-0 d-inline-flex align-items-center gap-2"
          to="/snippet"
        >
          <i className="bi bi-arrow-left" aria-hidden="true" />
          {t("snippetMine")}
        </Link>
        <div className="d-flex flex-wrap gap-2">
          {isBrowsable(snippet.gitwebUrl) ? (
            <a
              className="btn btn-outline-primary d-inline-flex align-items-center"
              href={snippet.gitwebUrl}
              rel="noreferrer"
              target="_blank"
              title={t("snippetOpenGitweb")}
              aria-label={t("snippetOpenGitweb")}
            >
              <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
            </a>
          ) : null}
          <button
            className="btn btn-primary d-inline-flex align-items-center gap-2"
            type="button"
            onClick={() => void actions.copyLink(snippet.id)}
          >
            <i className="bi bi-share" aria-hidden="true" />
            {t("snippetCopyLink")}
          </button>
          {canDelete ? (
            <button
              className="btn btn-outline-danger d-inline-flex align-items-center gap-2"
              type="button"
              disabled={actions.deletingId === snippet.id}
              onClick={async () => {
                if (await actions.remove(snippet.id)) {
                  clearCommentDrafts(currentUser?.id ?? "", snippet.id);
                  navigate("/snippet");
                }
              }}
            >
              {actions.deletingId === snippet.id ? (
                <span className="spinner-border spinner-border-sm" />
              ) : (
                <i className="bi bi-trash" aria-hidden="true" />
              )}
              {t("snippetDelete")}
            </button>
          ) : null}
        </div>
      </div>

      <div className="card card-info card-outline review-workbench">
        <div className="card-header border-bottom">
          <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
            <div className="min-w-0">
              <h3 className="card-title review-header-title text-break">
                {snippet.name ?? snippet.title}
              </h3>
              <div className="text-secondary small">
                {t("snippetSharedBy")} {userLabel(snippet.owner)} -{" "}
                <DateTimeText
                  label={t("snippetCreatedAt")}
                  value={snippet.createdAt}
                />
              </div>
              {snippet.description ? (
                <p className="snippet-description text-break mt-2 mb-0">
                  {snippet.description}
                </p>
              ) : null}
            </div>
            <div className="d-flex flex-wrap align-items-center gap-2">
              {commits.some((commit) => commit.hash) ? (
                <span className="badge review-meta-badge">
                  <i className="bi bi-git me-1" aria-hidden="true" />
                  {commits.length} {t("commits")}
                </span>
              ) : null}
              <span className="badge review-meta-badge">
                <i className="bi bi-file-diff me-1" aria-hidden="true" />
                {files.length} {t("snippetFiles")}
              </span>
              {comments.threads.length ? (
                <span className="badge review-meta-badge">
                  <i className="bi bi-chat-left-text me-1" aria-hidden="true" />
                  {comments.threads.length} {t("snippetComments")}
                </span>
              ) : null}
              <span className="badge text-bg-success">+{additions}</span>
              <span className="badge text-bg-danger">-{deletions}</span>
              <span
                className="badge review-meta-badge"
                title={t("snippetExpiryHint")}
              >
                <i className="bi bi-hourglass-split me-1" aria-hidden="true" />
                <DateTimeText
                  label={t("snippetExpiresAt")}
                  value={snippet.expiresAt}
                />
              </span>
            </div>
          </div>
        </div>
        <div className="card-body review-files-pane">
          <SnippetCommits
            key={snippet.id}
            commits={commits}
            comments={comments}
            gitwebUrl={isBrowsable(snippet.gitwebUrl) ? snippet.gitwebUrl : ""}
            fileLink={fileLink}
          />
        </div>
      </div>
    </div>
  );
}
