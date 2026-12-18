import { useEffect, useState } from "react";
import { apiRequest } from "../../api/client";
import { useAuth } from "../../auth/AuthProvider";
import { useI18n } from "../../i18n/I18nProvider";
import type { SnippetSummary } from "../../types/api";
import { errorText } from "../review/review-display";
import { SnippetListItem } from "./SnippetListItem";
import { useSnippetActions } from "./useSnippetActions";

/** The caller's snippets, loaded once; `null` while loading. */
export function useOwnSnippets() {
  const { idToken } = useAuth();
  const { t } = useI18n();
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

  const drop = (id: string) =>
    setSnippets((current) => (current ?? []).filter((item) => item.id !== id));

  return { snippets, error, drop };
}

/** The rows of "My snippets", with their share and delete actions. */
export function SnippetList({ list }: { list: ReturnType<typeof useOwnSnippets> }) {
  const { t } = useI18n();
  const actions = useSnippetActions();
  const { snippets, error } = list;

  if (error) {
    return <div className="alert alert-danger m-3">{error}</div>;
  }
  if (snippets === null) {
    return (
      <div className="d-flex justify-content-center py-4">
        <span className="spinner-border spinner-border-sm text-primary" />
      </div>
    );
  }
  if (!snippets.length) {
    return <div className="empty-state">{t("snippetMineEmpty")}</div>;
  }
  return (
    <div className="list-group list-group-flush">
      {snippets.map((snippet) => (
        <SnippetListItem
          key={snippet.id}
          snippet={snippet}
          deleting={actions.deletingId === snippet.id}
          onCopy={() => void actions.copyLink(snippet.id)}
          onDelete={async () => {
            if (await actions.remove(snippet.id)) {
              list.drop(snippet.id);
            }
          }}
        />
      ))}
    </div>
  );
}
