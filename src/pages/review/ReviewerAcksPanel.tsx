import type { ReactNode } from "react";
import { DateTimeText } from "../../components/DateTimeText";
import { UserAvatar } from "../../components/UserAvatar";
import { useI18n } from "../../i18n/I18nProvider";
import type { ReviewItem, ReviewUserSummary } from "../../types/api";
import { reviewerAcks } from "./review-display";

type ReviewerAcksPanelProps = {
  review: ReviewItem;
  idToken: string | null;
  renderUserLabel: (user: ReviewUserSummary) => ReactNode;
};

/**
 * Who acked the review and who still has to, as GitHub lists reviewers: the
 * review is acked only once every row is green.
 */
export function ReviewerAcksPanel({
  review,
  idToken,
  renderUserLabel,
}: ReviewerAcksPanelProps) {
  const { t } = useI18n();
  const rows = reviewerAcks(review);
  const doneCount = rows.filter((row) => row.done).length;
  const commitCount = review.commits.length;

  return (
    <section className="reviewer-acks mb-3">
      <header className="reviewer-acks-header">
        <span className="form-label mb-0">{t("reviewerAcks")}</span>
        <span className="text-secondary small">
          {doneCount}/{rows.length} {t("reviewersAckedProgress")}
        </span>
      </header>
      {rows.length ? (
        <ul className="reviewer-acks-list">
          {rows.map(({ reviewer, ackedCount, lastAckAt, done }) => (
            <li key={reviewer.userId} className="reviewer-acks-row">
              <UserAvatar user={reviewer.user} idToken={idToken} />
              <span className="reviewer-acks-name text-truncate">
                {renderUserLabel(reviewer.user)}
              </span>
              {done ? (
                <span className="reviewer-acks-state is-done">
                  <i className="bi bi-check-circle-fill" aria-hidden="true" />
                  {t("reviewerAcked")}
                  <DateTimeText
                    className="reviewer-acks-date"
                    label={t("reviewerAcked")}
                    value={lastAckAt}
                  />
                </span>
              ) : ackedCount > 0 ? (
                <span className="reviewer-acks-state is-partial">
                  <i className="bi bi-circle-half" aria-hidden="true" />
                  {ackedCount}/{commitCount} {t("commitsAckedProgress")}
                </span>
              ) : (
                <span className="reviewer-acks-state is-waiting">
                  <i className="bi bi-circle" aria-hidden="true" />
                  {t("reviewerAckPending")}
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className="text-secondary small">{t("noReviewers")}</div>
      )}
    </section>
  );
}
