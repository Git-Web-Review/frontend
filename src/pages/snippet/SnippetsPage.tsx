import { useEffect, useState } from "react";
import { apiRequest } from "../../api/client";
import { useAuth } from "../../auth/AuthProvider";
import { useI18n } from "../../i18n/I18nProvider";
import type { SnippetSummary } from "../../types/api";
import { errorText } from "../review/review-display";
import { SnippetComposer } from "./SnippetComposer";
import { SnippetListItem } from "./SnippetListItem";
import { useSnippetActions } from "./useSnippetActions";

/** Paste something to share it, and the snippets already shared. */
export function SnippetsPage() {
  const { idToken } = useAuth();
  const { t } = useI18n();
  const actions = useSnippetActions();
  const [snippets, setSnippets] = useState<SnippetSummary[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!idToken) {
      return;
    }
    apiRequest<SnippetSummary[]>("/snippets", idToken)
      .then(setSnippets)
      .catch((loadError: unknown) => setError(errorText(loadError, t)));
  }, [idToken]);

  return (
    <div className="row g-4">
      <div className="col-12">
        <SnippetComposer creating={actions.creating} onCreate={(body) => void actions.create(body)} />
      </div>
      <div className="col-12">
        <div className="card dashboard-panel">
          <div className="card-header d-flex align-items-center gap-2">
            <h3 className="card-title mb-0">{t("snippetMine")}</h3>
            {snippets?.length ? (
              <span className="badge review-meta-badge">{snippets.length}</span>
            ) : null}
          </div>
          {error ? <div className="alert alert-danger m-3">{error}</div> : null}
          {snippets === null && !error ? (
            <div className="d-flex justify-content-center py-4">
              <span className="spinner-border spinner-border-sm text-primary" />
            </div>
          ) : snippets?.length ? (
            <div className="list-group list-group-flush">
              {snippets.map((snippet) => (
                <SnippetListItem
                  key={snippet.id}
                  snippet={snippet}
                  deleting={actions.deletingId === snippet.id}
                  onCopy={() => void actions.copyLink(snippet.id)}
                  onDelete={async () => {
                    if (await actions.remove(snippet.id)) {
                      setSnippets((current) =>
                        (current ?? []).filter((item) => item.id !== snippet.id),
                      );
                    }
                  }}
                />
              ))}
            </div>
          ) : snippets ? (
            <div className="empty-state">{t("snippetMineEmpty")}</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
