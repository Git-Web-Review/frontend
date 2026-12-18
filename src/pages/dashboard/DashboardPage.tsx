import { Fragment, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest } from "../../api/client";
import { useAuth } from "../../auth/AuthProvider";
import { useI18n } from "../../i18n/I18nProvider";
import type { TranslationKey } from "../../i18n/translations";
import { useConfirm } from "../../layout/ConfirmProvider";
import { useToast } from "../../layout/ToastProvider";
import type { ReviewDeletion, ReviewItem } from "../../types/api";
import { errorText, fieldPlaceholder } from "../review/review-display";
import { canManageReview } from "../review/review-permissions";
import {
  commitLogMatches,
  projectSection,
  sectionProject,
  type DashboardSection,
  type PersonalSection,
} from "./dashboard-utils";
import { CreateReviewModal } from "./CreateReviewModal";
import { DASHBOARD_PANEL_ID, ReviewSection } from "./ReviewSection";
import { useCreateReview } from "./useCreateReview";
import { useReviewDashboard } from "./useReviewDashboard";
import { SnippetList, useOwnSnippets } from "../snippet/SnippetList";

/** Not a review section: the caller's snippets, between personal and project tabs. */
const SNIPPETS_TAB = "snippets";

/**
 * The personal review lists, as tabs: reviews you opened, reviews waiting on
 * you, closed ones. The projects you own follow, one tab each.
 */
const DASHBOARD_TABS: Array<{
  section: PersonalSection;
  icon: string;
  labelKey: TranslationKey;
  emptyKey: TranslationKey;
}> = [
  {
    section: "owned",
    icon: "bi-pencil-square",
    labelKey: "ownedReviews",
    emptyKey: "emptyOwned",
  },
  {
    section: "assigned",
    icon: "bi-inbox",
    labelKey: "assignedReviews",
    emptyKey: "emptyAssigned",
  },
  {
    section: "done",
    icon: "bi-check2-all",
    labelKey: "doneReviews",
    emptyKey: "emptyDone",
  },
  {
    section: "all",
    icon: "bi-shield-lock",
    labelKey: "allOpenReviews",
    emptyKey: "emptyAllOpen",
  },
];

/** Closes the open review actions menu on a click anywhere outside one. */
function useCloseReviewActionsOnOutsideClick(
  openReviewActionsId: string | null,
  close: () => void,
) {
  useEffect(() => {
    if (!openReviewActionsId) {
      return;
    }

    const closeReviewActions = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest(".review-actions")) {
        return;
      }

      close();
    };

    document.addEventListener("mousedown", closeReviewActions);

    return () => document.removeEventListener("mousedown", closeReviewActions);
  }, [openReviewActionsId]);
}

export function DashboardPage() {
  const { currentUser, idToken } = useAuth();
  const { t } = useI18n();
  const { showToast } = useToast();
  const confirm = useConfirm();
  const [errorMessage, setErrorMessage] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  // An unknown value falls back to the first tab, like a removed project.
  const tabParam = searchParams.get("tab") ?? "owned";
  const showSnippets = tabParam === SNIPPETS_TAB;
  const activeSection = (showSnippets ? "owned" : tabParam) as DashboardSection;
  const snippets = useOwnSnippets();
  const [openReviewActionsId, setOpenReviewActionsId] = useState<string | null>(
    null,
  );
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);
  const reviews = useReviewDashboard(activeSection);
  const create = useCreateReview({
    onError: setErrorMessage,
    onCreated: reviews.loadDashboard,
  });

  useCloseReviewActionsOnOutsideClick(openReviewActionsId, () =>
    setOpenReviewActionsId(null),
  );

  const deleteReview = async (review: ReviewItem) => {
    if (!idToken || !canManageReview(review, currentUser)) {
      return;
    }

    // Close the actions menu first so it does not linger behind the dialog.
    setOpenReviewActionsId(null);
    if (
      !(await confirm({
        title: t("confirmDeleteReviewTitle"),
        message: t("confirmDeleteReviewMessage"),
        confirmLabel: t("confirmDelete"),
        danger: true,
      }))
    ) {
      return;
    }

    setDeletingReviewId(review.id);
    setErrorMessage("");
    try {
      await apiRequest<ReviewDeletion>(`/reviews/${review.id}`, idToken, {
        method: "DELETE",
      });
      showToast(t("reviewDeleted"));
      await reviews.loadDashboard();
    } catch (error) {
      setErrorMessage(errorText(error, t));
    } finally {
      setDeletingReviewId(null);
    }
  };

  const tabs: Array<{
    section: DashboardSection | typeof SNIPPETS_TAB;
    icon: string;
    label: string;
    emptyMessage: string;
  }> = [
    ...DASHBOARD_TABS.filter(
      (tab) => tab.section !== "all" || currentUser?.role === "ADMIN",
    ).map((tab) => ({
      section: tab.section,
      icon: tab.icon,
      label: t(tab.labelKey),
      emptyMessage: t(tab.emptyKey),
    })),
    {
      section: SNIPPETS_TAB,
      icon: "bi-file-diff",
      label: t("snippetMine"),
      emptyMessage: t("snippetMineEmpty"),
    },
    ...reviews.projects.map((project) => ({
      section: projectSection(project),
      icon: "bi-folder2-open",
      label: project,
      emptyMessage: t("emptyProject"),
    })),
  ];
  // A project removed from the user's ownership falls back to the first tab.
  const activeTab = tabs.find((tab) => tab.section === tabParam) ?? tabs[0];
  const { preview } = create;

  return (
    <div className="row g-4">
      <div className="col-12">
        <div className="card dashboard-create-card">
          <div className="card-header">
            <h3 className="card-title">{t("pasteGitweb")}</h3>
          </div>
          <div className="card-body">
            <div>
              <label className="form-label" htmlFor="gitweb-url">
                {t("gitwebUrl")}
              </label>
              <div className="input-group w-100">
                <span className="input-group-text">
                  <i className="bi bi-link-45deg" aria-hidden="true" />
                </span>
                <input
                  className="form-control"
                  id="gitweb-url"
                  value={create.gitwebUrl}
                  onChange={(event) => create.setGitwebUrl(event.target.value)}
                  placeholder={t("pasteGitwebPlaceholder")}
                />
                <button
                  className="btn btn-primary d-inline-flex align-items-center gap-2"
                  onClick={() => void create.previewReview()}
                  disabled={
                    !create.gitwebUrl || !idToken || create.previewLoading
                  }
                >
                  {create.previewLoading ? (
                    <span className="spinner-border spinner-border-sm" />
                  ) : (
                    <i className="bi bi-git" aria-hidden="true" />
                  )}
                  {t("createReview")}
                </button>
                <Link
                  className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
                  to={
                    create.gitwebUrl.trim()
                      ? `/snippet?url=${encodeURIComponent(create.gitwebUrl.trim())}`
                      : "/snippet"
                  }
                  title={t("snippetHint")}
                >
                  <i className="bi bi-eye" aria-hidden="true" />
                  {t("snippet")}
                </Link>
              </div>
            </div>
            {errorMessage ? (
              <div className="alert alert-danger mb-0 mt-3">{errorMessage}</div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="col-12">
        <ul className="nav nav-tabs dashboard-tabs" role="tablist">
          {tabs.map((tab) => (
            <Fragment key={tab.section}>
              {tab.section === projectSection(reviews.projects[0] ?? "") ? (
                <li
                  aria-hidden="true"
                  className="dashboard-tabs-group"
                  role="presentation"
                >
                  {t("projectReviews")}
                </li>
              ) : null}
              <li className="nav-item" role="presentation">
                <button
                  aria-controls={DASHBOARD_PANEL_ID}
                  aria-selected={activeTab.section === tab.section}
                  className={
                    activeTab.section === tab.section
                      ? "nav-link active"
                      : "nav-link"
                  }
                  id={`dashboard-tab-${tab.section}`}
                  role="tab"
                  title={
                    tab.section !== SNIPPETS_TAB &&
                    sectionProject(tab.section) !== null
                      ? `${t("sourceProject")} ${tab.label}`
                      : undefined
                  }
                  type="button"
                  onClick={() =>
                    setSearchParams({ tab: tab.section }, { replace: true })
                  }
                >
                  <i className={`bi ${tab.icon}`} aria-hidden="true" />
                  {tab.label}
                  {(
                    tab.section === SNIPPETS_TAB
                      ? snippets.snippets || snippets.error
                      : reviews.loaded
                  ) ? (
                    <span className="badge">
                      {tab.section === SNIPPETS_TAB
                        ? (snippets.snippets?.length ?? 0)
                        : reviews.pageOf(tab.section).total}
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="skeleton skeleton-count"
                    />
                  )}
                </button>
              </li>
            </Fragment>
          ))}
        </ul>
        {activeTab.section === SNIPPETS_TAB ? (
          <div
            aria-labelledby={`dashboard-tab-${SNIPPETS_TAB}`}
            className="dashboard-panel"
            id={DASHBOARD_PANEL_ID}
            role="tabpanel"
            tabIndex={-1}
          >
            <SnippetList list={snippets} />
          </div>
        ) : (
          <ReviewSection
            key={activeTab.section}
            section={activeTab.section}
            emptyMessage={activeTab.emptyMessage}
            loaded={reviews.loaded}
            page={reviews.pageOf(activeTab.section)}
            loadingMore={!!reviews.loadingSections[activeTab.section]}
            hasMore={reviews.hasMoreReviews(activeTab.section)}
            loadMoreRef={reviews.loadMoreRef}
            currentUser={currentUser}
            openReviewActionsId={openReviewActionsId}
            onToggleActions={(reviewId) =>
              setOpenReviewActionsId((currentId) =>
                currentId === reviewId ? null : reviewId,
              )
            }
            deletingReviewId={deletingReviewId}
            onDelete={(review) => void deleteReview(review)}
          />
        )}
      </div>

      {create.modalOpen && preview ? (
        <CreateReviewModal
          idToken={idToken}
          preview={preview}
          createTitle={create.title}
          onTitleChange={create.changeTitle}
          createCommitHashes={create.commitHashes}
          onToggleCommitHash={create.toggleCommitHash}
          onSetAllCommitHashes={create.setAllCommitHashes}
          createReviewerUserIds={create.reviewerUserIds}
          onReviewersChange={create.setReviewerUserIds}
          reviewFieldDefs={create.reviewFieldDefs}
          createFieldValues={create.fieldValues}
          onFieldValueChange={create.setFieldValue}
          fieldPlaceholder={(type) => fieldPlaceholder(type, t)}
          commitLogMatches={commitLogMatches(
            preview,
            create.commitLogLinkRules,
            t("commitLogMatch"),
          )}
          createLoading={create.createLoading}
          onClose={create.closeModal}
          onConfirm={() => void create.createReview()}
        />
      ) : null}
    </div>
  );
}
