import { useEffect, useMemo, useRef, useState } from "react";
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
import {
  draftLocations,
  readCommentDrafts,
  writeCommentDrafts,
} from "../review/comment-drafts";
import { targetKey } from "../review/comment-threads";
import { useStableCallback } from "../review/DiffFileLines";
import { highlightOncePresent } from "../review/highlight-element";
import { useDraftRestore } from "../review/hooks/useDraftRestore";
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
  // <App> only routes here once signed in, and mounts afresh per snippet.
  const draftOwnerId = currentUser?.id ?? "";
  const [storedDrafts] = useState(() =>
    readCommentDrafts(draftOwnerId, snippetId),
  );
  const storedComment = Object.values(storedDrafts.newComments).at(-1);
  // Hiding it keeps what was typed, only Cancel and posting throw it away.
  const [composer, setComposer] = useState<{
    target: CommentTarget;
    open: boolean;
  } | null>(storedComment ? { target: storedComment.target, open: true } : null);
  const target = composer?.open ? composer.target : null;
  const [draft, setDraft] = useState(storedComment?.message ?? "");
  const [savingNew, setSavingNew] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>(
    storedDrafts.replies,
  );
  const [savingIds, setSavingIds] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(
    storedDrafts.edit?.messageId ?? null,
  );
  const [editDraft, setEditDraft] = useState(storedDrafts.edit?.message ?? "");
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

  // Until the comments load, an edit cannot be told from an untouched message.
  const editUnchanged =
    editDraft.trim() ===
    comments.find((comment) => comment.id === editingId)?.message.trim();
  useEffect(() => {
    writeCommentDrafts(draftOwnerId, snippetId, {
      newComments: composer
        ? {
            [targetKey(composer.target)]: {
              target: composer.target,
              message: draft,
            },
          }
        : {},
      openTargetKey: target && targetKey(target),
      replies: replyDrafts,
      edit:
        editingId && !editUnchanged
          ? { messageId: editingId, message: editDraft }
          : null,
    });
  }, [composer, draft, replyDrafts, editingId, editDraft, editUnchanged]);

  const stopScrollRef = useRef<(() => void) | null>(null);
  useDraftRestore({
    drafts: storedDrafts,
    loaded,
    threads,
    expansion,
    show: ({ anchorId }) => {
      stopScrollRef.current = highlightOncePresent(anchorId);
      return true;
    },
  });
  useEffect(() => () => stopScrollRef.current?.(), []);

  const toggleComment = useStableCallback((next: CommentTarget) => {
    setComposer((current) => ({
      target: next,
      open: !(current?.open && sameTarget(current.target, next)),
    }));
  });

  const closeComposer = () => {
    setComposer(null);
    setDraft("");
  };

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
      closeComposer();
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
      onCancel={closeComposer}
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
            commentId={thread.commentId}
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
    /** The commit holding the message left unposted, to open on it. */
    draftCommitKey: draftLocations(storedDrafts, threads)[0]?.target
      .commitHash,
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
