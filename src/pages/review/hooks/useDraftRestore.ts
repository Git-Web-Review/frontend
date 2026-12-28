import { useEffect, useRef, useState } from "react";
import {
  draftLocations,
  type CommentDrafts,
  type DraftLocation,
} from "../comment-drafts";
import type { ReviewCommentThread } from "../review-utils";
import type { ThreadExpansion } from "./useThreadExpansion";

/**
 * Opens the page on the message left unposted there, the last one typed. A
 * link to a precise comment or line still leads to it, unless that message
 * was typed on that very link. Returns how to give up, for a reader who moved
 * before the page was loaded.
 */
export function useDraftRestore({
  drafts,
  loaded,
  threads,
  expansion,
  show,
}: {
  /** As stored when the page opened. */
  drafts: CommentDrafts;
  loaded: boolean;
  threads: ReviewCommentThread[];
  expansion: ThreadExpansion;
  /** False when the page has no place for it: the next message is tried. */
  show: (location: DraftLocation) => boolean;
}) {
  const [linkedElsewhere] = useState(() => {
    const { search } = window.location;
    const params = new URLSearchParams(search);
    return (
      (params.has("comment") || params.has("file")) &&
      search !== drafts.last?.search
    );
  });
  const restoredRef = useRef(false);

  useEffect(() => {
    if (!loaded || restoredRef.current) {
      return;
    }
    restoredRef.current = true;
    const thread = linkedElsewhere
      ? null
      : draftLocations(drafts, threads).find(show)?.thread;
    if (thread) {
      // The draft may be in a folded resolved thread, or on a hidden reply.
      if (!expansion.isCommentThreadExpanded(thread)) {
        expansion.toggleCommentThreadExpanded(thread);
      }
      if (drafts.edit && !expansion.areRepliesExpanded(thread)) {
        expansion.toggleRepliesExpanded(thread);
      }
      if (!expansion.isDiscussionExpanded(thread)) {
        expansion.toggleDiscussionExpanded(thread);
      }
    }
  }, [loaded]);

  return () => {
    restoredRef.current = true;
  };
}
