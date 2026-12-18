import { useEffect, useState } from "react";
import { apiRequest } from "../../../api/client";
import { useAuth } from "../../../auth/AuthProvider";
import { useI18n } from "../../../i18n/I18nProvider";
import {
  realtimeNotificationEvent,
  type RealtimeNotificationEvent,
} from "../../../realtime/events";
import type {
  CommitLogLinkRule,
  ReviewComment,
  ReviewField,
  ReviewItem,
} from "../../../types/api";
import { errorText } from "../review-display";
import { sortedByCreatedAt } from "../comment-threads";
import { notificationMatchesReview, stringFromPayload } from "../review-utils";

/**
 * The review, its comments and the settings it is displayed with. A realtime
 * notification about the review reloads the review, without its patches,
 * and only the comment thread it is about (every comment on a new version).
 */
// The admin-defined fields are the same on every review: the last list seen
// lets the loading page lay them out before the review answers.
const REVIEW_FIELDS_KEY = "reviewFields";

export const cachedReviewFields = (): ReviewField[] => {
  try {
    return JSON.parse(localStorage.getItem(REVIEW_FIELDS_KEY) ?? "[]");
  } catch {
    return [];
  }
};

export function useReviewData(
  reviewId: string,
  onReviewLoaded: (review: ReviewItem) => void,
) {
  const { idToken } = useAuth();
  const { t } = useI18n();
  const [review, setReview] = useState<ReviewItem | null>(null);
  const [commitLogLinkRules, setCommitLogLinkRules] = useState<
    CommitLogLinkRule[]
  >([]);
  const [reviewFieldDefs, setReviewFieldDefs] = useState<ReviewField[]>([]);
  const [reviewComments, setReviewComments] = useState<ReviewComment[]>([]);
  const [loadingReview, setLoadingReview] = useState(false);
  // False until the first review, comments, fields and link rules have all
  // answered: the page then renders whole, never with a false "no comments".
  const [loaded, setLoaded] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const reportError = (error: unknown) => setErrorMessage(errorText(error, t));

  const loadReview = async () => {
    if (!idToken) {
      return;
    }

    setLoadingReview(true);
    setErrorMessage("");
    try {
      const nextReview = await apiRequest<ReviewItem>(
        `/reviews/${reviewId}`,
        idToken,
      );
      setReview(nextReview);
      onReviewLoaded(nextReview);
    } catch (error) {
      reportError(error);
    } finally {
      setLoadingReview(false);
    }
  };

  const refreshReviewSnapshot = async () => {
    if (!idToken) {
      return;
    }

    setReview(await apiRequest<ReviewItem>(`/reviews/${reviewId}`, idToken));
  };

  const loadCommitLogLinkRules = async () => {
    if (!idToken) {
      return;
    }

    setCommitLogLinkRules(
      await apiRequest<CommitLogLinkRule[]>("/commit-log-link-rules", idToken),
    );
  };

  const loadReviewFieldDefs = async () => {
    if (!idToken) {
      return;
    }

    const fields = await apiRequest<ReviewField[]>("/review-fields", idToken);
    setReviewFieldDefs(fields);
    localStorage.setItem(REVIEW_FIELDS_KEY, JSON.stringify(fields));
  };

  const loadReviewComments = async () => {
    if (!idToken) {
      setReviewComments([]);
      return;
    }

    setReviewComments(
      await apiRequest<ReviewComment[]>(
        `/reviews/${reviewId}/comments`,
        idToken,
      ),
    );
  };

  /** One thread, after a realtime event about it. */
  const loadCommentThread = async (commentId: string) => {
    if (!idToken) {
      return;
    }

    const thread = await apiRequest<ReviewComment[]>(
      `/reviews/${reviewId}/comments?commentId=${commentId}`,
      idToken,
    );
    setReviewComments((current) =>
      sortedByCreatedAt([
        ...current.filter((comment) => comment.commentId !== commentId),
        ...thread,
      ]),
    );
  };

  useEffect(() => {
    if (!idToken) {
      return;
    }
    void Promise.allSettled([
      loadReview(),
      loadCommitLogLinkRules(),
      loadReviewFieldDefs(),
      loadReviewComments(),
    ]).then(() => setLoaded(true));
  }, [idToken, reviewId]);

  useEffect(() => {
    if (!idToken || !review) {
      return;
    }

    const refreshCurrentReview = (event: Event) => {
      const realtimeEvent = event as CustomEvent<RealtimeNotificationEvent>;
      if (!notificationMatchesReview(realtimeEvent.detail, review)) {
        return;
      }

      // Only the part of the page the event changed is fetched again.
      const payload = realtimeEvent.detail.payload as Record<string, unknown>;
      const commentId = stringFromPayload(payload, "commentId");
      void refreshReviewSnapshot().catch(reportError);
      if (realtimeEvent.detail.type === "REVIEW_NEW_VERSION") {
        void loadReviewComments().catch(reportError);
      } else if (commentId) {
        void loadCommentThread(commentId).catch(reportError);
      }
    };

    window.addEventListener(realtimeNotificationEvent, refreshCurrentReview);
    return () => {
      window.removeEventListener(
        realtimeNotificationEvent,
        refreshCurrentReview,
      );
    };
  }, [idToken, review]);

  return {
    reviewId,
    review,
    setReview,
    commitLogLinkRules,
    reviewFieldDefs,
    reviewComments,
    setReviewComments,
    loadingReview,
    loaded,
    errorMessage,
    setErrorMessage,
    reportError,
    loadReview,
    loadReviewComments,
    refreshReviewSnapshot,
  };
}

export type ReviewData = ReturnType<typeof useReviewData>;
