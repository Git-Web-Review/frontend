import { Link } from "react-router-dom";
import {
  SkeletonBar,
  SkeletonBox,
  SkeletonStatus,
} from "../../components/Skeleton";
import { useI18n } from "../../i18n/I18nProvider";
import {
  CommitCardSkeleton,
  DiffFileCardSkeleton,
} from "../review/DiffSkeleton";

/** The snippet page with the markup of SnippetViewPage, bars for the data. */
export function SnippetViewSkeleton() {
  const { t } = useI18n();

  return (
    <SkeletonStatus label={t("loadingSnippet")}>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
        <Link
          className="btn btn-link px-0 d-inline-flex align-items-center gap-2"
          to="/snippet"
        >
          <i className="bi bi-arrow-left" aria-hidden="true" />
          {t("snippetMine")}
        </Link>
        <div className="d-flex flex-wrap gap-2">
          <SkeletonBox
            className="btn btn-primary d-inline-flex align-items-center gap-2"
            text={
              <>
                <i className="bi bi-share" />
                {t("snippetCopyLink")}
              </>
            }
          />
        </div>
      </div>

      <div className="card card-info card-outline review-workbench">
        <div className="card-header border-bottom">
          <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
            <div className="min-w-0">
              <h3 className="card-title review-header-title text-break">
                <SkeletonBar width="min(320px, 50vw)" />
              </h3>
              <div className="text-secondary small">
                <SkeletonBar width="220px" />
              </div>
            </div>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <SkeletonBox
                className="badge review-meta-badge"
                text="0 commits"
              />
              <SkeletonBox className="badge review-meta-badge" text="0 files" />
              <SkeletonBox className="badge" text="+00" />
              <SkeletonBox className="badge" text="-00" />
              <SkeletonBox
                className="badge review-meta-badge"
                text="01/01/27 11:00"
              />
            </div>
          </div>
        </div>
        <div className="card-body review-files-pane">
          <CommitCardSkeleton
            commentButton={false}
            filesLabel={t("commitFiles")}
            logLabel={t("gitwebLog")}
            subject
          />
          <DiffFileCardSkeleton lines={12} />
        </div>
      </div>
    </SkeletonStatus>
  );
}
