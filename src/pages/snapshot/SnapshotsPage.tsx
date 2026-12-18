import { useEffect, useState } from "react";
import { apiRequest } from "../../api/client";
import { useAuth } from "../../auth/AuthProvider";
import { useI18n } from "../../i18n/I18nProvider";
import type { SnapshotSummary } from "../../types/api";
import { errorText } from "../review/review-display";
import { SnapshotComposer } from "./SnapshotComposer";
import { SnapshotListItem } from "./SnapshotListItem";
import { useSnapshotActions } from "./useSnapshotActions";

/** Paste something to share it, and the snapshots already shared. */
export function SnapshotsPage() {
  const { idToken } = useAuth();
  const { t } = useI18n();
  const actions = useSnapshotActions();
  const [snapshots, setSnapshots] = useState<SnapshotSummary[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!idToken) {
      return;
    }
    apiRequest<SnapshotSummary[]>("/snapshots", idToken)
      .then(setSnapshots)
      .catch((loadError: unknown) => setError(errorText(loadError, t)));
  }, [idToken]);

  return (
    <div className="row g-4">
      <div className="col-12">
        <SnapshotComposer creating={actions.creating} onCreate={(body) => void actions.create(body)} />
      </div>
      <div className="col-12">
        <div className="card dashboard-panel">
          <div className="card-header d-flex align-items-center gap-2">
            <h3 className="card-title mb-0">{t("snapshotMine")}</h3>
            {snapshots?.length ? (
              <span className="badge review-meta-badge">{snapshots.length}</span>
            ) : null}
          </div>
          {error ? <div className="alert alert-danger m-3">{error}</div> : null}
          {snapshots === null && !error ? (
            <div className="d-flex justify-content-center py-4">
              <span className="spinner-border spinner-border-sm text-primary" />
            </div>
          ) : snapshots?.length ? (
            <div className="list-group list-group-flush">
              {snapshots.map((snapshot) => (
                <SnapshotListItem
                  key={snapshot.id}
                  snapshot={snapshot}
                  deleting={actions.deletingId === snapshot.id}
                  onCopy={() => void actions.copyLink(snapshot.id)}
                  onDelete={async () => {
                    if (await actions.remove(snapshot.id)) {
                      setSnapshots((current) =>
                        (current ?? []).filter((item) => item.id !== snapshot.id),
                      );
                    }
                  }}
                />
              ))}
            </div>
          ) : snapshots ? (
            <div className="empty-state">{t("snapshotMineEmpty")}</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
