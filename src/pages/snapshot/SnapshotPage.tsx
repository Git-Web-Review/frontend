import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiRequest } from "../../api/client";
import { useAuth } from "../../auth/AuthProvider";
import { useI18n } from "../../i18n/I18nProvider";
import type { ReviewDiff } from "../../types/api";
import { errorText } from "../review/review-display";
import { parseSnapshot, type SnapshotCommit } from "./parse-snapshot";
import { SnapshotFileCard } from "./SnapshotFileCard";

type SnapshotResponse = {
  fetchError: string | null;
  commits: {
    hash: string;
    message: string;
    authorName: string;
    authorEmail: string;
    gitDiff: ReviewDiff;
  }[];
};

const isLink = (text: string) => /^(?:https?|git):\/\/\S+$/i.test(text);

/**
 * Reads a commit, a patch or a git-web link in the diff viewer, without
 * opening a review. A link goes in `?url=`, so the page can be shared.
 */
export function SnapshotPage() {
  const { idToken } = useAuth();
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const linkedUrl = searchParams.get("url") ?? "";
  const [input, setInput] = useState(linkedUrl);
  const [commits, setCommits] = useState<SnapshotCommit[] | null>(null);
  const [gitwebUrl, setGitwebUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const showLink = async (url: string) => {
    if (!idToken) {
      return;
    }
    setLoading(true);
    try {
      const snapshot = await apiRequest<SnapshotResponse>(
        "/reviews/snapshot",
        idToken,
        { method: "POST", body: JSON.stringify({ gitwebUrl: url }) },
      );
      setError(snapshot.fetchError ?? "");
      setGitwebUrl(url);
      setCommits(
        snapshot.commits.map((commit) => ({
          hash: commit.hash,
          header: `commit ${commit.hash}\nAuthor: ${commit.authorName} <${commit.authorEmail}>\n\n${commit.message}`,
          files: commit.gitDiff.files,
        })),
      );
    } catch (requestError) {
      setError(errorText(requestError, t));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (linkedUrl) {
      setInput(linkedUrl);
      void showLink(linkedUrl);
    }
  }, [linkedUrl, idToken]);

  const show = () => {
    const text = input.trim();
    setError("");
    if (isLink(text)) {
      if (text === linkedUrl) {
        void showLink(text);
      } else {
        setSearchParams({ url: text });
      }
      return;
    }

    setSearchParams({});
    setGitwebUrl("");
    const parsed = parseSnapshot(text);
    setCommits(parsed);
    if (!parsed.some((commit) => commit.files.length)) {
      setError(t("snapshotNoDiff"));
    }
  };

  return (
    <div className="row g-4">
      <div className="col-12">
        <div className="card">
          <div className="card-body">
            <label className="form-label" htmlFor="snapshot-input">
              {t("snapshotInput")}
            </label>
            <textarea
              className="form-control font-monospace"
              id="snapshot-input"
              rows={isLink(input.trim()) ? 1 : 6}
              value={input}
              placeholder={t("snapshotPlaceholder")}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                  show();
                }
              }}
            />
            <button
              className="btn btn-primary mt-3 d-inline-flex align-items-center gap-2"
              type="button"
              disabled={!input.trim() || loading}
              onClick={show}
            >
              {loading ? (
                <span className="spinner-border spinner-border-sm" />
              ) : (
                <i className="bi bi-eye" aria-hidden="true" />
              )}
              {t("snapshotShow")}
            </button>
            {error ? (
              <div className="alert alert-danger mb-0 mt-3">{error}</div>
            ) : null}
          </div>
        </div>
      </div>
      {commits?.map((commit, index) => (
        <div className="col-12 snapshot-view" key={`${index}:${commit.hash}`}>
          {commit.header ? (
            <pre className="card card-body mb-3 small snapshot-header">
              {commit.header}
            </pre>
          ) : null}
          {commit.files.map((file, fileIndex) => (
            <SnapshotFileCard
              key={`${fileIndex}:${file.path}`}
              file={file}
              gitwebUrl={gitwebUrl}
              commitHash={commit.hash ?? ""}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
