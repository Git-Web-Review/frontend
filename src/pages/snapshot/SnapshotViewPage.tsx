import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ApiClientError, apiRequest } from "../../api/client";
import { useAuth } from "../../auth/AuthProvider";
import { DateTimeText } from "../../components/DateTimeText";
import { useI18n } from "../../i18n/I18nProvider";
import type { Snapshot } from "../../types/api";
import { errorText, userLabel } from "../review/review-display";
import { parseSnapshot } from "./parse-snapshot";
import { SnapshotCommits } from "./SnapshotCommits";
import { useSnapshotActions } from "./useSnapshotActions";
import { useSnapshotComments } from "./useSnapshotComments";

const isBrowsable = (url: string | null): url is string =>
  !!url && /^https?:\/\//i.test(url);

/** A shared snapshot, read as a review's Files tab, without comments. */
export function SnapshotViewPage() {
  const { snapshotId = "" } = useParams<{ snapshotId: string }>();
  const { idToken, currentUser } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const actions = useSnapshotActions();
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [error, setError] = useState<{ notFound: boolean; message: string } | null>(null);

  useEffect(() => {
    if (!idToken) {
      return;
    }
    setSnapshot(null);
    setError(null);
    apiRequest<Snapshot>(`/snapshots/${snapshotId}`, idToken)
      .then(setSnapshot)
      .catch((loadError: unknown) =>
        setError({
          notFound:
            loadError instanceof ApiClientError &&
            (loadError.status === 404 || loadError.status === 400),
          message: errorText(loadError, t),
        }),
      );
  }, [idToken, snapshotId]);

  const comments = useSnapshotComments(snapshotId, snapshot?.owner.id ?? "");
  const commits = useMemo(
    () => (snapshot ? parseSnapshot(snapshot.content) : []),
    [snapshot],
  );

  if (error) {
    return (
      <div className="card">
        <div className="empty-state">
          <i className="bi bi-hourglass-bottom fs-3 d-block mb-2" aria-hidden="true" />
          <p className="mb-3">{error.notFound ? t("snapshotNotFound") : error.message}</p>
          <Link className="btn btn-outline-secondary" to="/snapshot">
            {t("snapshotBack")}
          </Link>
        </div>
      </div>
    );
  }

  if (!snapshot) {
    return (
      <div className="d-flex justify-content-center py-5">
        <span className="spinner-border text-primary" />
      </div>
    );
  }

  const files = commits.flatMap((commit) => commit.files);
  const additions = files.reduce((sum, file) => sum + file.additions, 0);
  const deletions = files.reduce((sum, file) => sum + file.deletions, 0);
  const canDelete =
    currentUser?.id === snapshot.owner.id || currentUser?.role === "ADMIN";

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
        <Link className="btn btn-link px-0 d-inline-flex align-items-center gap-2" to="/snapshot">
          <i className="bi bi-arrow-left" aria-hidden="true" />
          {t("snapshotMine")}
        </Link>
        <div className="d-flex flex-wrap gap-2">
          {isBrowsable(snapshot.gitwebUrl) ? (
            <a
              className="btn btn-outline-primary d-inline-flex align-items-center"
              href={snapshot.gitwebUrl}
              rel="noreferrer"
              target="_blank"
              title={t("snapshotOpenGitweb")}
              aria-label={t("snapshotOpenGitweb")}
            >
              <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
            </a>
          ) : null}
          <button
            className="btn btn-primary d-inline-flex align-items-center gap-2"
            type="button"
            onClick={() => void actions.copyLink(snapshot.id)}
          >
            <i className="bi bi-share" aria-hidden="true" />
            {t("snapshotCopyLink")}
          </button>
          {canDelete ? (
            <button
              className="btn btn-outline-danger d-inline-flex align-items-center gap-2"
              type="button"
              disabled={actions.deletingId === snapshot.id}
              onClick={async () => {
                if (await actions.remove(snapshot.id)) {
                  navigate("/snapshot");
                }
              }}
            >
              {actions.deletingId === snapshot.id ? (
                <span className="spinner-border spinner-border-sm" />
              ) : (
                <i className="bi bi-trash" aria-hidden="true" />
              )}
              {t("snapshotDelete")}
            </button>
          ) : null}
        </div>
      </div>

      <div className="card card-info card-outline review-workbench">
        <div className="card-header border-bottom">
          <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
            <div className="min-w-0">
              <h3 className="card-title review-header-title text-break">{snapshot.title}</h3>
              <div className="text-secondary small">
                {t("snapshotSharedBy")} {userLabel(snapshot.owner)} -{" "}
                <DateTimeText label={t("snapshotCreatedAt")} value={snapshot.createdAt} />
              </div>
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
                {files.length} {t("snapshotFiles")}
              </span>
              {comments.threads.length ? (
                <span className="badge review-meta-badge">
                  <i className="bi bi-chat-left-text me-1" aria-hidden="true" />
                  {comments.threads.length} {t("snapshotComments")}
                </span>
              ) : null}
              <span className="badge text-bg-success">+{additions}</span>
              <span className="badge text-bg-danger">-{deletions}</span>
              <span className="badge review-meta-badge" title={t("snapshotExpiryHint")}>
                <i className="bi bi-hourglass-split me-1" aria-hidden="true" />
                <DateTimeText label={t("snapshotExpiresAt")} value={snapshot.expiresAt} />
              </span>
            </div>
          </div>
        </div>
        <div className="card-body review-files-pane">
          <SnapshotCommits
            key={snapshot.id}
            commits={commits}
            comments={comments}
            gitwebUrl={isBrowsable(snapshot.gitwebUrl) ? snapshot.gitwebUrl : ""}
          />
        </div>
      </div>
    </div>
  );
}
