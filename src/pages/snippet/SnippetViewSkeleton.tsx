import { Link } from "react-router-dom";
import { SkeletonBar, SkeletonStatus } from "../../components/Skeleton";
import { useI18n } from "../../i18n/I18nProvider";

/** A file card header and a few diff lines, as the loaded snippet shows. */
function FileCardSkeleton({ lines }: { lines: string[] }) {
  return (
    <div className="card mb-3">
      <div className="card-header py-2 d-flex align-items-center gap-2 diff-file-header">
        <i className="bi bi-chevron-down" />
        <SkeletonBar kind="inline" width="35%" />
        <SkeletonBar kind="pill" width="32px" />
        <SkeletonBar kind="pill" width="32px" />
      </div>
      <div className="card-body py-2 font-monospace">
        {lines.map((width, index) => (
          <SkeletonBar key={index} width={width} />
        ))}
      </div>
    </div>
  );
}

/** The snippet page with its real chrome and bars in place of the data. */
export function SnippetViewSkeleton() {
  const { t } = useI18n();

  return (
    <SkeletonStatus label={t("loadingSnippet")}>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
        <Link
          className="btn btn-link px-0 d-inline-flex align-items-center gap-2"
          tabIndex={-1}
          to="/snippet"
        >
          <i className="bi bi-arrow-left" />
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
          <FileCardSkeleton lines={["60%", "85%", "40%", "75%", "55%"]} />
          <FileCardSkeleton lines={["70%", "45%", "80%"]} />
        </div>
      </div>
    </SkeletonStatus>
  );
}
