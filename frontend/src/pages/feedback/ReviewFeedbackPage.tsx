/**
 * Review Study · Deep-Link Ownership & Binding Gate (`/student/cases/:caseId/review-study/:submissionId/feedback`).
 *
 * Enforces strict caseId, submissionId, REVIEW_STUDY mode, INV-01 PUBLISHED, and student ownership
 * validation (`evaluateFeedbackBinding`) so unauthorized or mismatched bookmarks/links render
 * authentic 403 / 404 states, while valid authorized links redirect seamlessly to the unified
 * Split-Pane workspace (`/student/cases/:caseId/review-study?section=feedback`).
 */

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import { ArrowLeft, FileSearch, ShieldAlert } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/feedback";
import { PATHS, buildPath, withQuery } from "@/routes/paths";
import { caseService } from "@/services/caseService";
import { reviewStudyService } from "@/services/reviewStudyService";
import { useAuthStore } from "@/stores/authStore";

import { evaluateFeedbackBinding } from "./ReviewFeedback.helpers";

type GateState =
  | { status: "loading" }
  | { status: "unauthorized" }
  | { status: "notFound" }
  | { status: "error"; errorCode?: number | string }
  | { status: "ready" };

export function ReviewFeedbackPage() {
  const { caseId = "", submissionId } = useParams<{ caseId: string; submissionId?: string }>();
  const user = useAuthStore((state) => state.user);
  if (user?.role !== "STUDENT") return null;
  return (
    <BoundReviewFeedbackGate
      key={JSON.stringify([caseId, submissionId, user.id])}
      caseId={caseId}
      submissionId={submissionId}
      currentUserId={user.id}
    />
  );
}

function BoundReviewFeedbackGate({
  caseId,
  submissionId,
  currentUserId,
}: {
  caseId: string;
  submissionId?: string;
  currentUserId: string;
}) {
  const { t } = useTranslation();
  const [state, setState] = useState<GateState>({ status: "loading" });
  const [reloadTrigger, setReloadTrigger] = useState(0);
  const requestSeqRef = useRef(0);
  const activeBindingKey = `${caseId}::${submissionId ?? ""}::${currentUserId ?? ""}`;
  const activeBindingKeyRef = useRef(activeBindingKey);
  useLayoutEffect(() => {
    activeBindingKeyRef.current = activeBindingKey;
  }, [activeBindingKey]);

  useEffect(() => {
    let alive = true;
    const requestSeq = ++requestSeqRef.current;
    const bindingKey = activeBindingKey;

    async function run() {
      const isStale = () =>
        !alive || requestSeqRef.current !== requestSeq || activeBindingKeyRef.current !== bindingKey;

      if (!caseId) {
        if (!isStale()) setState({ status: "notFound" });
        return;
      }

      try {
        const caseData = await caseService.getCaseById(caseId);
        if (isStale()) return;
        if (caseData.id !== caseId || caseData.learningMode !== "REVIEW_STUDY") {
          setState({ status: "notFound" });
          return;
        }

        const submission = submissionId
          ? await reviewStudyService.getSubmissionById(submissionId)
          : await reviewStudyService.getMySubmission(caseId);

        if (isStale()) return;

        const binding = evaluateFeedbackBinding({
          routeCaseId: caseId,
          routeSubmissionId: submissionId,
          currentUserId,
          caseData,
          submission,
        });
        if (binding !== "ready") {
          setState({ status: binding });
          return;
        }

        setState({ status: "ready" });
      } catch (err: unknown) {
        if (isStale()) return;
        if (isAxiosError(err)) {
          if (err.response?.status === 403) {
            setState({ status: "unauthorized" });
            return;
          }
          if (err.response?.status === 404) {
            setState({ status: "notFound" });
            return;
          }
        }
        const code = isAxiosError(err) ? err.response?.status : undefined;
        setState({ status: "error", errorCode: code });
      }
    }

    void run();

    return () => {
      alive = false;
    };
  }, [caseId, submissionId, currentUserId, reloadTrigger, activeBindingKey]);

  if (state.status === "loading") {
    return (
      <div
        role="status"
        aria-label={t("states.loading.label")}
        className="grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
        <div className="h-[520px] rounded-eb-xl bg-surface shadow-eb-card motion-safe:animate-pulse lg:col-span-5" />
        <div className="h-[580px] rounded-eb-xl bg-surface shadow-eb-card motion-safe:animate-pulse lg:col-span-7" />
      </div>
    );
  }

  if (state.status === "unauthorized") {
    return (
      <div className="flex flex-1 flex-col py-12">
        <EmptyState
          icon={ShieldAlert}
          title={t("g5.feedback.unauthorizedTitle")}
          description={t("g5.feedback.unauthorizedBody")}
          action={{
            label: t("g5.feedback.backToDesk"),
            to: PATHS.STUDENT.DESK,
            icon: ArrowLeft,
          }}
          actionVariant="primary"
        />
      </div>
    );
  }

  if (state.status === "notFound") {
    return (
      <div className="flex flex-1 flex-col py-12">
        <EmptyState
          icon={FileSearch}
          title={t("g5.feedback.notFoundTitle")}
          description={t("g5.feedback.notFoundBody")}
          action={{
            label: t("g5.feedback.backToDesk"),
            to: PATHS.STUDENT.DESK,
            icon: ArrowLeft,
          }}
          actionVariant="secondary"
        />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="flex flex-1 flex-col py-12">
        <ErrorState
          errorCode={state.errorCode}
          onRetry={() => {
            setState({ status: "loading" });
            setReloadTrigger((n) => n + 1);
          }}
        />
      </div>
    );
  }

  return (
    <Navigate
      to={withQuery(buildPath(PATHS.STUDENT.REVIEW_STUDY, { caseId }), {
        section: "feedback",
      })}
      replace
    />
  );
}
