import { SkeletonBar, SkeletonStatus } from "../../components/Skeleton";
import { GitBranchIcon } from "../../components/GitBranchIcon";
import { useI18n } from "../../i18n/I18nProvider";

const SOURCE_ITEMS = [
  { icon: <i className="bi bi-box" />, label: "sourceProject" },
  { icon: <GitBranchIcon />, label: "sourceBranch" },
  { icon: <i className="bi bi-git" />, label: "sourceCommit" },
  { icon: <i className="bi bi-clock-history" />, label: "gitwebFetchedAt" },
] as const;

/**
 * The review page with its real chrome (actions, tabs, labels) and bars in
 * place of the data, so the loaded review lands where the eye already is.
 */
export function ReviewPageSkeleton() {
  const { t } = useI18n();

  return (
    <SkeletonStatus className="review-page" label={t("loadingReview")}>
      <div className="d-flex justify-content-end gap-2 mb-3">
        <SkeletonBar kind="btn" width="38px" />
        <SkeletonBar kind="btn" width="110px" />
        <SkeletonBar kind="btn" width="96px" />
      </div>

      <div className="card-header border-bottom-0">
        <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
          <div className="flex-grow-1">
            <SkeletonBar kind="title" width="55%" />
            <SkeletonBar width="35%" />
          </div>
          <div className="d-flex align-items-center gap-2">
            <SkeletonBar kind="pill" width="90px" />
            <SkeletonBar kind="pill" width="36px" />
            <SkeletonBar kind="pill" width="72px" />
          </div>
        </div>
      </div>
      <div className="card-header p-0 border-bottom">
        <ul className="nav nav-tabs card-header-tabs px-3 pt-2">
          <li className="nav-item">
            <span className="nav-link active">
              <i className="bi bi-info-circle me-1" />
              {t("overview")}
            </span>
          </li>
          <li className="nav-item">
            <span className="nav-link">
              <i className="bi bi-file-diff me-1" />
              {t("filesChanged")}{" "}
              <span className="skeleton skeleton-count ms-1" />
            </span>
          </li>
          <li className="nav-item">
            <span className="nav-link">
              <i className="bi bi-chat-square-text me-1" />
              {t("discussion")}{" "}
              <span className="skeleton skeleton-count ms-1" />
            </span>
          </li>
        </ul>
      </div>

      <div className="card card-info card-outline review-workbench">
        <div className="card-body">
          <div className="row g-4">
            <div className="col-lg-7">
              <dl className="review-description-summary mb-0 small">
                <dt>{t("reviewTitle")}</dt>
                <dd>
                  <SkeletonBar width="70%" />
                </dd>
                <dt>{t("description")}</dt>
                <dd>
                  <SkeletonBar width="95%" />
                  <SkeletonBar width="88%" />
                  <SkeletonBar width="60%" />
                </dd>
              </dl>
              <div className="commit-summary-grid mt-3 mb-3">
                {SOURCE_ITEMS.map((item) => (
                  <div className="commit-summary-item" key={item.label}>
                    <span className="commit-summary-icon">{item.icon}</span>
                    <span className="commit-summary-label">
                      {t(item.label)}
                    </span>
                    <span className="commit-summary-value">
                      <SkeletonBar kind="inline" width="70%" />
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="col-lg-5">
              <section className="reviewer-acks mb-3">
                <header className="reviewer-acks-header">
                  <span className="form-label mb-0">{t("reviewerAcks")}</span>
                </header>
                <ul className="reviewer-acks-list">
                  {["55%", "40%", "48%"].map((width) => (
                    <li className="reviewer-acks-row" key={width}>
                      <SkeletonBar kind="avatar" width="24px" />
                      <SkeletonBar kind="inline" width={width} />
                    </li>
                  ))}
                </ul>
              </section>
              <div className="mb-3">
                <span className="form-label d-block">{t("owner")}</span>
                <SkeletonBar kind="pill" width="160px" />
              </div>
              <div className="mb-3">
                <span className="form-label d-block">{t("reviewers")}</span>
                <SkeletonBar kind="btn" width="100%" />
              </div>
            </div>
          </div>
          <div className="mt-4">
            <h5 className="mb-2">
              <i className="bi bi-chat-left-text me-2" />
              {t("reviewComments")}
            </h5>
            <div className="border rounded p-3">
              <div className="d-flex align-items-center gap-2 mb-2">
                <SkeletonBar kind="avatar" width="24px" />
                <SkeletonBar kind="inline" width="30%" />
              </div>
              <SkeletonBar width="80%" />
              <SkeletonBar width="50%" />
            </div>
          </div>
        </div>
      </div>
    </SkeletonStatus>
  );
}
