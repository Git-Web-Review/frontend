import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../../api/client";
import { useAuth } from "../../auth/AuthProvider";
import { useI18n } from "../../i18n/I18nProvider";
import { useConfirm } from "../../layout/ConfirmProvider";
import { useToast } from "../../layout/ToastProvider";
import type { SnippetSummary } from "../../types/api";
import { errorText } from "../review/review-display";
import { copyText, snippetUrl } from "./snippet-share";

export type SnippetCreateBody = {
  gitwebUrl?: string;
  content?: string;
  title?: string;
  name?: string;
  description?: string;
  repository?: string;
};

/** Copying, creating and deleting snippets, with their toasts. */
export function useSnippetActions() {
  const { idToken } = useAuth();
  const { t } = useI18n();
  const { showToast } = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const copyLink = async (id: string) => {
    const copied = await copyText(snippetUrl(id));
    showToast(
      t(copied ? "snippetLinkCopied" : "copyFailed"),
      copied ? "success" : "danger",
    );
  };

  /** Saves the snippet, copies its link and opens it. */
  const create = async (body: SnippetCreateBody) => {
    if (!idToken) {
      return;
    }
    setCreating(true);
    try {
      const snippet = await apiRequest<SnippetSummary>("/snippets", idToken, {
        method: "POST",
        body: JSON.stringify(body),
      });
      const copied = await copyText(snippetUrl(snippet.id));
      showToast(t(copied ? "snippetCreatedCopied" : "snippetCreated"));
      navigate(`/snippet/${snippet.id}`);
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
        title: t("snippetDeleteTitle"),
        message: t("snippetDeleteMessage"),
        confirmLabel: t("confirmDelete"),
        danger: true,
      }))
    ) {
      return false;
    }
    setDeletingId(id);
    try {
      await apiRequest(`/snippets/${id}`, idToken, { method: "DELETE" });
      showToast(t("snippetDeleted"));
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
