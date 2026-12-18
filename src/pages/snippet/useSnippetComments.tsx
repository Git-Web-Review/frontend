import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../../api/client";
import { useAuth } from "../../auth/AuthProvider";
import {
  realtimeNotificationEvent,
  type RealtimeNotificationEvent,
} from "../../realtime/events";
import { useI18n } from "../../i18n/I18nProvider";
import { useConfirm } from "../../layout/ConfirmProvider";
import { useToast } from "../../layout/ToastProvider";
import type { ReviewComment, SnippetComment } from "../../types/api";
import type { CommentMessageActions } from "../review/CommentMessages";
import { CommentReplyForm } from "../review/CommentReplyForm";
import { useStableCallback } from "../review/DiffFileLines";
import { useThreadExpansion } from "../review/hooks/useThreadExpansion";
import { InlineCommentComposer } from "../review/InlineCommentComposer";
import { InlineCommentThreads } from "../review/InlineCommentThreads";
import { MarkdownView } from "../review/MarkdownView";
import { errorText, reviewUserSummaryOf, userLabel } from "../review/review-display";
import type { CommentTarget, ReviewCommentThread } from "../review/review-utils";
import { sameTarget, snippetThreads } from "./snippet-threads";

/**
 * The threads of a snippet and everything the review's comment components
 * need to show and change them.
 */
export function useSnippetComments(snippetId: string, ownerId: string) {
  const { idToken, currentUser } = useAuth();
  const { t } = useI18n();
  const { showToast } = useToast();
  const confirm = useConfirm();
  const expansion = useThreadExpansion();
  const [comments, setComments] = useState<SnippetComment[]>([]);
  // False until the first answer, so the page waits instead of showing none.
  const [loaded, setLoaded] = useState(false);
  const [target, setTarget] = useState<CommentTarget | null>(null);
  const [draft, setDraft] = useState("");
  const [savingNew, setSavingNew] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [savingIds, setSavingIds] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const base = `/snippets/${snippetId}/comments`;

  const reload = async () => {
    if (idToken) {
      setComments(await apiRequest<SnippetComment[]>(base, idToken));
    }
  };

  useEffect(() => {
    if (!idToken) {
      return;
    }
    reload()
      .catch((error: unknown) => showToast(errorText(error, t), "danger"))
      .finally(() => setLoaded(true));
  }, [idToken, snippetId]);

  // Someone else changed a thread: their change shows without a refresh.
  useEffect(() => {
    const onEvent = (event: Event) => {
      const payload = (event as CustomEvent<RealtimeNotificationEvent>).detail
        ?.payload as { snippetId?: unknown } | undefined;
      if (payload?.snippetId === snippetId) {
        void reload().catch(() => undefined);
      }
    };
    window.addEventListener(realtimeNotificationEvent, onEvent);
    return () => window.removeEventListener(realtimeNotificationEvent, onEvent);
  }, [idToken, snippetId]);

  /** Runs a change under a saving flag, then reloads the threads. */
  const run = async (key: string, change: (token: string) => Promise<unknown>) => {
    if (!idToken) {
      return false;
    }
    setSavingIds((current) => [...current, key]);
    try {
      await change(idToken);
      await reload();
      return true;
    } catch (error) {
      showToast(errorText(error, t), "danger");
      return false;
    } finally {
      setSavingIds((current) => current.filter((id) => id !== key));
    }
  };

  const threads = useMemo(
    () => snippetThreads(snippetId, comments),
    [snippetId, comments],
  );

  const toggleComment = useStableCallback((next: CommentTarget) => {
    setTarget((current) => (current && sameTarget(current, next) ? null : next));
  });

  const addComment = async (message: string) => {
    if (!target || !idToken) {
      return;
    }
    setSavingNew(true);
    try {
      await apiRequest(base, idToken, {
        method: "POST",
        body: JSON.stringify({ ...target, message }),
      });
      setTarget(null);
      setDraft("");
      await reload();
    } catch (error) {
      showToast(errorText(error, t), "danger");
    } finally {
      setSavingNew(false);
    }
  };

  const reply = async (thread: ReviewCommentThread, resolve = false) => {
    const message = replyDrafts[thread.commentId]?.trim();
    if (!message) {
      return;
    }
    const sent = await run(`reply:${thread.commentId}`, async (token) => {
      await apiRequest(`${base}/${thread.commentId}/replies`, token, {
        method: "POST",
        body: JSON.stringify({ message }),
      });
      if (resolve) {
        await apiRequest(`${base}/${thread.commentId}/done`, token, {
          method: "PUT",
          body: JSON.stringify({ done: true }),
        });
      }
    });
    if (sent) {
      setReplyDrafts((current) => ({ ...current, [thread.commentId]: "" }));
    }
  };

  const toggleDone = (thread: ReviewCommentThread) =>
    void run(`done:${thread.commentId}`, (token) =>
      apiRequest(`${base}/${thread.commentId}/done`, token, {
        method: "PUT",
        body: JSON.stringify({ done: !thread.done }),
      }),
    );

  const isOwn = (comment: ReviewComment) => comment.author.id === currentUser?.id;

  const messageActions: CommentMessageActions = {
    renderUserLabel: userLabel,
    idToken,
    roleLabel: (user) => (user.id === ownerId ? t("commentRoleAuthor") : null),
    editingCommentId: editingId,
    editCommentDraft: editDraft,
    savingEditCommentIds: savingIds
      .filter((key) => key.startsWith("edit:"))
      .map((key) => key.slice(5)),
    deletingCommentIds: savingIds
      .filter((key) => key.startsWith("delete:"))
      .map((key) => key.slice(7)),
    canEditComment: isOwn,
    canDeleteComment: (comment) => isOwn(comment) || currentUser?.role === "ADMIN",
    onStartEdit: (comment) => {
      setEditingId(comment.id);
      setEditDraft(comment.message);
    },
    onCancelEdit: () => setEditingId(null),
    onEditDraftChange: setEditDraft,
    onUpdateMessage: async (comment) => {
      const message = editDraft.trim();
      if (
        message &&
        (await run(`edit:${comment.id}`, (token) =>
          apiRequest(`${base}/${comment.id}`, token, {
            method: "PATCH",
            body: JSON.stringify({ message }),
          }),
        ))
      ) {
        setEditingId(null);
      }
    },
    onDeleteComment: async (comment) => {
      const isRoot = comment.id === comment.commentId;
      if (
        await confirm({
          title: t(isRoot ? "snippetDeleteThreadTitle" : "confirmDeleteCommentTitle"),
          message: t(isRoot ? "snippetDeleteThreadMessage" : "confirmDeleteCommentMessage"),
          confirmLabel: t("confirmDelete"),
          danger: true,
        })
      ) {
        void run(`delete:${comment.id}`, (token) =>
          apiRequest(`${base}/${comment.id}`, token, { method: "DELETE" }),
        );
      }
    },
  };

  const renderComposer = () => (
    <InlineCommentComposer
      draft={draft}
      saving={savingNew}
      labels={{
        placeholder: t("markdownCommentPlaceholder"),
        cancel: t("cancel"),
        submit: t("addComment"),
        previewEmpty: t("markdownPreviewEmpty"),
      }}
      renderMarkdown={(value) => <MarkdownView value={value} />}
      onDraftChange={setDraft}
      onCancel={() => setTarget(null)}
      onSubmit={(message) => void addComment(message)}
    />
  );

  const renderThreads = (shown: ReviewCommentThread[]) =>
    shown.length ? (
      <InlineCommentThreads
        threads={shown}
        actions={messageActions}
        expansion={expansion}
        canUpdateDone
        savingDoneCommentIds={savingIds
          .filter((key) => key.startsWith("done:"))
          .map((key) => key.slice(5))}
        onToggleDone={toggleDone}
        newReplyCount={() => 0}
        renderReplyForm={(thread) => (
          <CommentReplyForm
            draft={replyDrafts[thread.commentId] ?? ""}
            saving={savingIds.includes(`reply:${thread.commentId}`)}
            currentUser={reviewUserSummaryOf(currentUser)}
            idToken={idToken}
            compact
            canResolve={!thread.done}
            onDraftChange={(value) =>
              setReplyDrafts((current) => ({ ...current, [thread.commentId]: value }))
            }
            onSubmit={() => void reply(thread)}
            onSubmitAndResolve={() => void reply(thread, true)}
          />
        )}
      />
    ) : null;

  return {
    loaded,
    threads,
    target,
    toggleComment,
    renderComposer,
    renderThreads,
    participants: [
      ...new Map(comments.map((comment) => [comment.author.id, comment.author])).values(),
    ],
  };
}

export type SnippetComments = ReturnType<typeof useSnippetComments>;
