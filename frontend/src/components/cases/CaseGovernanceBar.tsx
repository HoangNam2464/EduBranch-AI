/**
 * Case editor action bar + publish dialog.
 * Figma page EduBranch AI – Screens:
 *  - 03.4 / 03.5 "Page actions": white card, radius 18, padding 20, 84 high, items centred and
 *    spread (space-between): left action · Learning/Case Lifecycle Stepper (720) · right actions (gap 8).
 *    Bar buttons are 44 high, padding 0 16, radius 8, Eduva/Body 14/20:
 *      left  bg/canvas + text/primary · approve bg/selected + text/link · publish action/primary + text/inverse;
 *      a locked button is drawn at 45% opacity.
 *  - 03.6: the four states (Draft · Reviewed · Approved · Published); Published has no left action.
 *  - 03.7: "Xuất bản Case Study" dialog, 560 wide: summary card (bg/surface-muted, radius 12, padding 16,
 *    gap 12) with checks, warning note (semantic/warning-bg, radius 10), Hủy bỏ + Xác nhận xuất bản.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CircleAlert, CircleCheck } from "lucide-react";
import { Button, CaseLifecycleStepper, Dialog, NoticeBanner, cx, FOCUS_RING } from "@/components/ds";
import type { CaseStatus } from "@/types";

export type GovernanceStatus = CaseStatus;

/** Error of a failed request: translated summary + optional backend text. */
export interface RequestError {
  summary: string;
  detail?: string;
}

export interface PublishSummary {
  title: string;
  /** e.g. "CS402 · Branching Study · 3 điểm quyết định · 3 kết cục". */
  meta: string;
  /** Pre-publish checks derived from the loaded case. */
  checks: Array<{ label: string; ok: boolean }>;
  /** Course code or name for the dialog description; omitted when unknown. */
  course?: string;
}

interface CaseGovernanceBarProps {
  status: GovernanceStatus;
  /** Case version number for clone dialog & CTA label. */
  version?: number;
  /** Next version number to assign when cloning (MAX(version) + 1). */
  nextVersion?: number;
  /** True when >= 1 student attempt/submission exists on this PUBLISHED version. */
  hasStudentActivity?: boolean;
  /** Sibling unpublished draft case ID in the same case_group_id, if one exists. */
  unpublishedDraftCaseId?: string;
  /** True when a higher version already exists in this case_group_id. */
  isSuperseded?: boolean;
  /** A save or status request is in flight: every action is disabled. */
  saving?: boolean;
  /** The editor has unsaved changes (Approve is blocked until they are saved). */
  dirty?: boolean;
  publish: PublishSummary;
  onSaveReviewed: () => void;
  onSaveDraft: () => void;
  onApprove: () => void;
  /** Resolves null when the backend accepted PUBLISHED (the dialog then closes), else the error. */
  onConfirmPublish: () => Promise<RequestError | null>;
  /** Called when publishing failed after the dialog was already closed. */
  onPublishErrorAfterClose: (error: RequestError) => void;
  onRevertToDraft: () => void;
  onCopyLink: () => void;
  onCreateNewVersion?: () => Promise<boolean> | boolean;
  onOpenDraftVersion?: (draftCaseId: string) => void;
  className?: string;
}

export interface GovernanceActionVisibility {
  showSaveDraft: boolean;
  saveDraftDisabled: boolean;
  showSaveAndReview: boolean;
  approveDisabled: boolean;
  showApproveNeedsSaveHint: boolean;
}

export function computeGovernanceActionVisibility(params: {
  status: GovernanceStatus;
  dirty: boolean;
  saving: boolean;
}): GovernanceActionVisibility {
  const { status, dirty, saving } = params;
  const showApproveNeedsSaveHint = status === "REVIEWED" && dirty;
  return {
    showSaveDraft: status === "DRAFT" || status === "REVIEWED",
    saveDraftDisabled: saving || !dirty,
    showSaveAndReview: status === "DRAFT",
    approveDisabled: status === "DRAFT" || saving || showApproveNeedsSaveHint,
    showApproveNeedsSaveHint,
  };
}

const BAR_BUTTON = cx(
  "inline-flex min-h-11 max-w-full shrink items-center justify-center gap-2 rounded-eb-md px-3.5 py-2 text-center text-[14px] leading-5 font-normal whitespace-normal transition-colors sm:h-11 sm:shrink-0 sm:px-4 sm:py-0 sm:whitespace-nowrap",
  "enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-45",
  FOCUS_RING,
);
const LEFT_BUTTON = cx(BAR_BUTTON, "bg-canvas text-ink enabled:hover:bg-surface-hover");
const APPROVE_BUTTON = cx(BAR_BUTTON, "bg-selected text-link enabled:hover:bg-primary-subtle-hover");
const PRIMARY_BUTTON = cx(BAR_BUTTON, "bg-primary text-ink-inverse enabled:hover:bg-primary-hover");

export function CaseGovernanceBar({
  status,
  version = 1,
  nextVersion,
  hasStudentActivity = false,
  unpublishedDraftCaseId,
  isSuperseded = false,
  saving = false,
  dirty = false,
  publish,
  onSaveReviewed,
  onSaveDraft,
  onApprove,
  onConfirmPublish,
  onPublishErrorAfterClose,
  onRevertToDraft,
  onCopyLink,
  onCreateNewVersion,
  onOpenDraftVersion,
  className,
}: CaseGovernanceBarProps) {
  const { t } = useTranslation();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [cloneDialogOpen, setCloneDialogOpen] = useState(false);
  const [publishError, setPublishError] = useState<RequestError | null>(null);
  const openRef = useRef(false);
  const approveHintId = useId();
  const lockedHintId = useId();
  const resolvedNextVersion = nextVersion ?? version + 1;

  useEffect(() => {
    openRef.current = dialogOpen;
  }, [dialogOpen]);

  function openDialog() {
    setPublishError(null);
    setDialogOpen(true);
  }

  async function confirmCloneVersion() {
    if (!onCreateNewVersion) return;
    const ok = await onCreateNewVersion();
    if (ok) setCloneDialogOpen(false);
  }

  async function confirmPublish() {
    setPublishError(null);
    const error = await onConfirmPublish();
    if (!error) {
      setDialogOpen(false);
      return;
    }
    if (openRef.current) setPublishError(error);
    else onPublishErrorAfterClose(error);
  }

  const busy = (label: ReactNode) => (saving ? t("caseReview.bar.saving") : label);
  const visibility = computeGovernanceActionVisibility({ status, dirty, saving });
  const approveBlocked = visibility.showApproveNeedsSaveHint;

  return (
    <>
      <div
        role="group"
        aria-label={t("caseReview.bar.label")}
        className={cx(
          "relative z-10 flex max-w-full min-w-0 flex-col gap-3 rounded-eb-xl bg-surface px-4 py-3 sm:px-5 md:grid md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:justify-between md:gap-x-6 md:gap-y-3 min-[1680px]:min-h-[76px] min-[1680px]:grid-cols-[auto_minmax(0,1fr)_auto]",
          className,
        )}
      >
        <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2 md:col-start-1 md:row-start-1">
          {status === "DRAFT" && (
            <>
              <button
                type="button"
                onClick={onSaveDraft}
                disabled={visibility.saveDraftDisabled}
                className={LEFT_BUTTON}
              >
                {busy(t("caseReview.bar.saveChanges"))}
              </button>
              <button
                type="button"
                onClick={onSaveReviewed}
                disabled={saving}
                className={APPROVE_BUTTON}
              >
                {busy(t("caseReview.bar.saveAndReview"))}
              </button>
            </>
          )}
          {status === "REVIEWED" && (
            <>
              <button type="button" onClick={onSaveDraft} disabled={saving || !dirty} className={LEFT_BUTTON}>
                {busy(t("caseReview.bar.saveChanges"))}
              </button>
              <button type="button" onClick={onRevertToDraft} disabled={saving} className={LEFT_BUTTON}>
                {busy(t("caseReview.bar.revertToDraft"))}
              </button>
            </>
          )}
          {status === "APPROVED" && (
            <button type="button" onClick={onRevertToDraft} disabled={saving} className={LEFT_BUTTON}>
              {busy(t("caseReview.bar.revertToDraft"))}
            </button>
          )}
          {status === "PUBLISHED" && (
            <>
              {!hasStudentActivity && !unpublishedDraftCaseId && !isSuperseded && (
                <button type="button" onClick={onRevertToDraft} disabled={saving} className={LEFT_BUTTON}>
                  {busy(t("caseReview.bar.revertToDraft"))}
                </button>
              )}
              {unpublishedDraftCaseId && onOpenDraftVersion ? (
                <button
                  type="button"
                  onClick={() => onOpenDraftVersion(unpublishedDraftCaseId)}
                  disabled={saving}
                  className={APPROVE_BUTTON}
                >
                  {t("caseReview.bar.openDraftVersion")}
                </button>
              ) : (
                onCreateNewVersion && (
                  <button
                    type="button"
                    onClick={() => setCloneDialogOpen(true)}
                    disabled={saving}
                    className={APPROVE_BUTTON}
                  >
                    {t("caseReview.bar.createNewVersion", { version: resolvedNextVersion })}
                  </button>
                )
              )}
            </>
          )}
        </div>

        <CaseLifecycleStepper
          status={status === "DRAFT" ? "draft" : status === "REVIEWED" ? "reviewed" : status === "APPROVED" ? "approved" : "published"}
          labels={[t("caseReview.status.DRAFT"), t("caseReview.status.REVIEWED"), t("caseReview.status.APPROVED"), t("caseReview.status.PUBLISHED")]}
          ariaLabel={t("caseReview.bar.stepper")}
          className="mx-auto w-full max-w-[720px] min-w-0 md:col-span-2 md:row-start-2 min-[1680px]:col-span-1 min-[1680px]:col-start-2 min-[1680px]:row-start-1"
        />

        <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2 md:col-start-2 md:row-start-1 md:justify-self-end min-[1680px]:col-start-3">
          <span id={lockedHintId} className="sr-only">
            {t(`caseReview.bar.locked.${status}`)}
          </span>
          {approveBlocked && (
            <span id={approveHintId} className="sr-only">
              {t("caseReview.bar.approveNeedsSave")}
            </span>
          )}
          {(status === "DRAFT" || status === "REVIEWED") && (
            <>
              <button
                type="button"
                onClick={onApprove}
                disabled={status === "DRAFT" || saving || approveBlocked}
                aria-describedby={status === "DRAFT" ? lockedHintId : approveBlocked ? approveHintId : undefined}
                title={status === "DRAFT" ? t("caseReview.bar.locked.DRAFT") : approveBlocked ? t("caseReview.bar.approveNeedsSave") : undefined}
                className={APPROVE_BUTTON}
              >
                {t("caseReview.bar.approve")}
              </button>
              <button
                type="button"
                disabled
                aria-describedby={lockedHintId}
                title={t(`caseReview.bar.locked.${status}`)}
                className={PRIMARY_BUTTON}
              >
                {t("caseReview.bar.publish")}
              </button>
            </>
          )}
          {status === "APPROVED" && (
            <button type="button" onClick={openDialog} disabled={saving} className={PRIMARY_BUTTON}>
              {t("caseReview.bar.publishForStudents")}
            </button>
          )}
          {status === "PUBLISHED" && (
            <button type="button" onClick={onCopyLink} className={PRIMARY_BUTTON}>
              {t("caseReview.bar.copyLink")}
            </button>
          )}
        </div>
      </div>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={t("caseReview.publishModal.title")}
        description={
          publish.course
            ? t("caseReview.publishModal.description", { course: publish.course })
            : t("caseReview.publishModal.descriptionNoCourse")
        }
        width={560}
      >
        <div className="mt-3 flex flex-col gap-5">
          <div className="flex flex-col gap-3 rounded-eb-lg bg-surface-muted p-4">
            <p className="text-[14px] leading-5 font-medium text-ink">{publish.title}</p>
            <p className="text-[12px] leading-4 font-normal text-ink-secondary">{publish.meta}</p>
            <ul className="flex flex-col gap-3">
              {publish.checks.map((check) => (
                <li key={check.label} className="flex items-center gap-2.5 text-[14px] leading-5 font-normal text-ink">
                  {check.ok ? (
                    <CircleCheck aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={0.85} className="shrink-0 text-success-text" />
                  ) : (
                    <CircleAlert aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={1.5} className="shrink-0 text-error-text" />
                  )}
                  <span>
                    <span className="sr-only">{check.ok ? t("caseReview.publishModal.checkOk") : t("caseReview.publishModal.checkFailed")} </span>
                    {check.label}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <NoticeBanner tone="important">
            {t("caseReview.publishModal.warning")}
          </NoticeBanner>

          {publishError && (
            <NoticeBanner tone="error" compact title={publishError.summary}>
              {publishError.detail ? t("caseReview.errors.detail", { detail: publishError.detail }) : undefined}
            </NoticeBanner>
          )}

          <div className="flex items-start justify-end gap-3">
            <Button variant="secondary" size="md" onClick={() => setDialogOpen(false)}>
              {t("caseReview.publishModal.cancel")}
            </Button>
            <Button variant="primary" size="md" onClick={() => void confirmPublish()} disabled={saving}>
              {saving ? t("caseReview.publishModal.publishing") : t("caseReview.publishModal.confirm")}
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={cloneDialogOpen}
        onClose={() => !saving && setCloneDialogOpen(false)}
        title={t("caseReview.versioning.cloneDialog.title", { nextVersion: resolvedNextVersion })}
        description={t("caseReview.versioning.cloneDialog.description", {
          currentVersion: version,
          nextVersion: resolvedNextVersion,
        })}
        width={520}
      >
        <div className="mt-4 flex items-start justify-end gap-3">
          <Button variant="secondary" size="md" onClick={() => setCloneDialogOpen(false)} disabled={saving}>
            {t("caseReview.versioning.cloneDialog.cancel")}
          </Button>
          <Button variant="primary" size="md" onClick={() => void confirmCloneVersion()} disabled={saving}>
            {saving
              ? t("caseReview.versioning.cloneDialog.creating")
              : t("caseReview.versioning.cloneDialog.confirm", { nextVersion: resolvedNextVersion })}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
