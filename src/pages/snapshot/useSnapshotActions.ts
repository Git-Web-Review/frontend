import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../../api/client";
import { useAuth } from "../../auth/AuthProvider";
import { useI18n } from "../../i18n/I18nProvider";
import { useConfirm } from "../../layout/ConfirmProvider";
import { useToast } from "../../layout/ToastProvider";
import type { SnapshotSummary } from "../../types/api";
import { errorText } from "../review/review-display";
import { copyText, snapshotUrl } from "./snapshot-share";

/** Copying, creating and deleting snapshots, with their toasts. */
export function useSnapshotActions() {
  const { idToken } = useAuth();
  const { t } = useI18n();
  const { showToast } = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const copyLink = async (id: string) => {
    const copied = await copyText(snapshotUrl(id));
    showToast(
      t(copied ? "snapshotLinkCopied" : "copyFailed"),
      copied ? "success" : "danger",
    );
  };

  /** Saves the snapshot, copies its link and opens it. */
  const create = async (body: {
    gitwebUrl?: string;
    content?: string;
    title?: string;
  }) => {
    if (!idToken) {
      return;
    }
    setCreating(true);
    try {
      const snapshot = await apiRequest<SnapshotSummary>(
        "/snapshots",
        idToken,
        { method: "POST", body: JSON.stringify(body) },
      );
      const copied = await copyText(snapshotUrl(snapshot.id));
      showToast(t(copied ? "snapshotCreatedCopied" : "snapshotCreated"));
      navigate(`/snapshot/${snapshot.id}`);
    } catch (error) {
      showToast(errorText(error, t), "danger");
    } finally {
      setCreating(false);
    }
  };

  /** Deletes after a confirmation; resolves true once deleted. */
  const remove = async (id: string) => {
    if (
      !idToken ||
      !(await confirm({
        title: t("snapshotDeleteTitle"),
        message: t("snapshotDeleteMessage"),
        confirmLabel: t("confirmDelete"),
        danger: true,
      }))
    ) {
      return false;
    }
    setDeletingId(id);
    try {
      await apiRequest(`/snapshots/${id}`, idToken, { method: "DELETE" });
      showToast(t("snapshotDeleted"));
      return true;
    } catch (error) {
      showToast(errorText(error, t), "danger");
      return false;
    } finally {
      setDeletingId(null);
    }
  };

  return { copyLink, create, creating, remove, deletingId };
}
