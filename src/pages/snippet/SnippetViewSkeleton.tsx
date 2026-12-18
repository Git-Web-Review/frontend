import { Link } from "react-router-dom";
import {
  SkeletonBar,
  SkeletonDiffFile,
  SkeletonStatus,
} from "../../components/Skeleton";
import { useI18n } from "../../i18n/I18nProvider";

/** The snippet page with its real chrome and bars in place of the data. */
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
        <div className="d-flex gap-2">
          <SkeletonBar kind="btn" width="38px" />
          <SkeletonBar kind="btn" width="120px" />
        </div>
      </div>

      <div className="card card-info card-outline review-workbench">
        <div className="card-header border-bottom">
          <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
            <div className="flex-grow-1">
              <SkeletonBar kind="title" width="45%" />
              <SkeletonBar width="30%" />
            </div>
            <div className="d-flex align-items-center gap-2">
              <SkeletonBar kind="pill" width="70px" />
              <SkeletonBar kind="pill" width="56px" />
              <SkeletonBar kind="pill" width="36px" />
              <SkeletonBar kind="pill" width="36px" />
            </div>
          </div>
        </div>
        <div className="card-body review-files-pane">
          <SkeletonDiffFile lines={6} />
          <SkeletonDiffFile lines={4} />
        </div>
      </div>
    </SkeletonStatus>
  );
}
