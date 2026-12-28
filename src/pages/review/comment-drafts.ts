import type { CommentTarget, ReviewCommentThread } from "./review-utils";

/**
 * Comments started on a review or a snippet and not posted yet. They are kept
 * in this browser only, never sent to the backend, so leaving or reloading the
 * page brings them back instead of losing them.
 */
export type CommentDrafts = {
  /** New threads, keyed like the page keys comment targets. */
  newComments: Record<string, { target: CommentTarget; message: string }>;
  /** The one whose composer was open. */
  openTargetKey: string | null;
  /** Replies, keyed by thread id. */
  replies: Record<string, string>;
  /** A posted message being rewritten. */
  edit: { messageId: string; message: string } | null;
  /** The message typed last, and the query string of the page it was on. */
  last: { key: string; search: string } | null;
};

const emptyCommentDrafts: CommentDrafts = {
  newComments: {},
  openTargetKey: null,
  replies: {},
  edit: null,
  last: null,
};

// Per user too: someone else signing in on this browser must not get them.
const storageKey = (userId: string, pageId: string) =>
  `review-comment-drafts:${userId}:${pageId}`;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const readCommentDrafts = (
  userId: string,
  pageId: string,
): CommentDrafts => {
  try {
    const raw = localStorage.getItem(storageKey(userId, pageId));
    const stored: unknown = raw ? JSON.parse(raw) : null;
    if (!isRecord(stored)) {
      return emptyCommentDrafts;
    }

    // Hand-edited or older entries: keep what still has the expected shape.
    const newComments = Object.fromEntries(
      Object.entries(isRecord(stored.newComments) ? stored.newComments : {})
        .filter(
          (entry): entry is [string, CommentDrafts["newComments"][string]] =>
            isRecord(entry[1]) &&
            isRecord(entry[1].target) &&
            typeof entry[1].message === "string",
        ),
    );
    const replies = Object.fromEntries(
      Object.entries(isRecord(stored.replies) ? stored.replies : {}).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      ),
    );
    const edit =
      isRecord(stored.edit) &&
      typeof stored.edit.messageId === "string" &&
      typeof stored.edit.message === "string"
        ? { messageId: stored.edit.messageId, message: stored.edit.message }
        : null;
    const openTargetKey =
      typeof stored.openTargetKey === "string" &&
      stored.openTargetKey in newComments
        ? stored.openTargetKey
        : null;
    const last =
      isRecord(stored.last) &&
      typeof stored.last.key === "string" &&
      typeof stored.last.search === "string"
        ? { key: stored.last.key, search: stored.last.search }
        : null;

    return { newComments, openTargetKey, replies, edit, last };
  } catch {
    return emptyCommentDrafts;
  }
};

const newCommentKey = (key: string) => `new:${key}`;
const editKey = (messageId: string) => `edit:${messageId}`;
const replyKey = (commentId: string) => `reply:${commentId}`;

type DraftMessages = Omit<CommentDrafts, "last">;

const messagesByKey = ({ newComments, replies, edit }: DraftMessages) =>
  new Map([
    ...Object.entries(newComments).map(
      ([key, { message }]) => [newCommentKey(key), message] as const,
    ),
    ...Object.entries(replies).map(
      ([commentId, message]) => [replyKey(commentId), message] as const,
    ),
    ...(edit ? [[editKey(edit.messageId), edit.message] as const] : []),
  ]);

/** The message that differs from what is stored, else the one before it. */
const lastTyped = (stored: CommentDrafts, drafts: DraftMessages) => {
  const before = messagesByKey(stored);
  const now = messagesByKey(drafts);
  const changed = [...now].find(([key, text]) => before.get(key) !== text);
  if (changed) {
    return { key: changed[0], search: window.location.search };
  }
  return stored.last && now.has(stored.last.key) ? stored.last : null;
};

/**
 * Stores what holds text: an emptied message is forgotten. False when the
 * browser refused to keep them (storage blocked or full).
 */
export const writeCommentDrafts = (
  userId: string,
  pageId: string,
  drafts: DraftMessages,
) => {
  const newComments = Object.fromEntries(
    Object.entries(drafts.newComments).filter(([, { message }]) =>
      message.trim(),
    ),
  );
  const replies = Object.fromEntries(
    Object.entries(drafts.replies).filter(([, message]) => message.trim()),
  );
  const edit = drafts.edit?.message.trim() ? drafts.edit : null;
  const kept = { ...drafts, newComments, replies, edit };
  const empty =
    !edit && !Object.keys(newComments).length && !Object.keys(replies).length;

  try {
    if (empty) {
      localStorage.removeItem(storageKey(userId, pageId));
    } else {
      localStorage.setItem(
        storageKey(userId, pageId),
        JSON.stringify({
          ...kept,
          last: lastTyped(readCommentDrafts(userId, pageId), kept),
        }),
      );
    }
    return true;
  } catch {
    return false;
  }
};

export const clearCommentDrafts = (userId: string, pageId: string) =>
  writeCommentDrafts(userId, pageId, emptyCommentDrafts);

/** Element ids of the boxes messages are written in, to scroll back to them. */
export const composerAnchorId = "comment-composer";
export const editAnchorId = (messageId: string) => `comment-edit-${messageId}`;
export const replyAnchorId = (commentId: string) =>
  `comment-reply-${commentId}`;

export type DraftLocation = {
  target: CommentTarget;
  /** The thread replied to or edited, none for a new comment. */
  thread: ReviewCommentThread | null;
  anchorId: string;
};

/** Where the messages left unposted are, the one typed last first. */
export const draftLocations = (
  drafts: CommentDrafts,
  threads: ReviewCommentThread[],
): DraftLocation[] => {
  const { newComments, edit, replies, last } = drafts;
  const locations = new Map<string, DraftLocation>();
  for (const [key, { target }] of Object.entries(newComments).reverse()) {
    locations.set(newCommentKey(key), {
      target,
      thread: null,
      anchorId: composerAnchorId,
    });
  }
  for (const thread of threads) {
    if (edit && thread.messages.some(({ id }) => id === edit.messageId)) {
      locations.set(editKey(edit.messageId), {
        target: thread,
        thread,
        anchorId: editAnchorId(edit.messageId),
      });
    }
    if (thread.commentId in replies) {
      locations.set(replyKey(thread.commentId), {
        target: thread,
        thread,
        anchorId: replyAnchorId(thread.commentId),
      });
    }
  }

  return [...locations]
    .sort(([left], [right]) => +(right === last?.key) - +(left === last?.key))
    .map(([, location]) => location);
};
