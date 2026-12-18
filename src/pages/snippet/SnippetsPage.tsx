import { useI18n } from "../../i18n/I18nProvider";
import { SnippetComposer } from "./SnippetComposer";
import { SnippetList, useOwnSnippets } from "./SnippetList";
import { useSnippetActions } from "./useSnippetActions";

/** Paste something to share it, and the snippets already shared. */
export function SnippetsPage() {
  const { t } = useI18n();
  const actions = useSnippetActions();
  const list = useOwnSnippets();

  return (
    <div className="row g-4">
      <div className="col-12">
        <SnippetComposer creating={actions.creating} onCreate={(body) => void actions.create(body)} />
      </div>
      <div className="col-12">
        <div className="card dashboard-panel">
          <div className="card-header d-flex align-items-center gap-2">
            <h3 className="card-title mb-0">{t("snippetMine")}</h3>
            {list.snippets?.length ? (
              <span className="badge review-meta-badge">{list.snippets.length}</span>
            ) : null}
          </div>
          <SnippetList list={list} />
        </div>
      </div>
    </div>
  );
}
