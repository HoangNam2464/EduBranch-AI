import { useElapsedSeconds } from "@/lib/useElapsedSeconds";
import { Component, createRef, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  Clock,
  FileCheck2,
  GitBranch,
  MessageSquareText,
  UserCheck,
  X,
  User,
} from "lucide-react";
import {
  AiOriginBadge,
  Button,
  Field,
  FilterControl,
  FOCUS_RING,
  MetricCard,
  NoticeBanner,
  OptionCard,
  Pagination,
  ResultCount,
  SearchField,
  SectionHeading,
  StatusPill,
  cleanOptionContent,
  cx,
  optionLetterAt,
  resolveNodeOptionLetter,
} from "@/components/ds";
import { SubmissionReviewList } from "@/components/feedback";
import { ErrorState } from "@/components/feedback/ErrorState";
import { formatDateTime } from "@/components/feedback/stateFormat";
import { CourseQuickSwitcher } from "@/pages/courses/components/CourseQuickSwitcher";
import { useAuthStore } from "@/stores/authStore";
import { useLecturerCourseCases } from "@/pages/statistics/useLecturerCourseCases";
import { caseService } from "@/services/caseService";
import type { CaseDetail, ReviewStudySubmission } from "@/types";
import {
  FEEDBACK_MAX_LENGTH,
  FEEDBACK_MIN_LENGTH,
  lecturerFeedbackService,
  type SubmissionReviewItem,
} from "@/services/lecturerFeedbackService";
import {
  countPendingSubmissions,
  filterSubmissions,
  groupStudentSubmissions,
  getFeedbackQueueNavigation,
  getHttpStatus,
  mapErrorToI18nKey,
  type FeedbackQueueNavigation,
} from "./lecturerFeedbackLogic";

function isSameSubmission(item: SubmissionReviewItem, target: SubmissionReviewItem) {
  return item.targetId === target.targetId && item.targetType === target.targetType &&
    item.caseId === target.caseId && item.studentId === target.studentId;
}

type WorkspaceFocusProps = {
  label: string;
  restoreFocus: (previousFocus: HTMLElement) => void;
  children: ReactNode;
};

class WorkspaceFocus extends Component<WorkspaceFocusProps, object, HTMLElement | null> {
  private readonly workspace = createRef<HTMLElement>();

  getSnapshotBeforeUpdate() {
    // Capture focus before React removes or disables the active control.
    const active = document.activeElement;
    return active instanceof HTMLElement && this.workspace.current?.contains(active) ? active : null;
  }

  componentDidUpdate(_previousProps: WorkspaceFocusProps, _previousState: object, previousFocus: HTMLElement | null) {
    if (!previousFocus) return;
    const active = document.activeElement;
    if (active === document.body || (active === previousFocus && previousFocus.matches(":disabled"))) {
      this.props.restoreFocus(previousFocus);
    }
  }

  render() {
    return (
      <section
        ref={this.workspace}
        className="flex flex-col gap-5 rounded-eb-xl bg-surface p-5 shadow-eb-card"
        aria-label={this.props.label}
      >
        {this.props.children}
      </section>
    );
  }
}

/**
 * 04.1 Hàng đợi Review và phản hồi lập luận & 05.3 Lecturer Student Submissions & Qualitative Feedback Workspace
 * Figma page EduBranch AI – Screens, node 483:14976 & Frame 05.3.
 *
 * Display student submissions from both Review Study and completed Branching Study attempts.
 * Client-side filtering by course, status with pending count, and sorting.
 * Qualitative feedback composer for lecturers (min 10 chars, strictly no AI grading / scores),
 *       saving feedback, transitioning Review Study status to REVIEWED.
 */
export interface LecturerFeedbackPageProps {
  fixedCourseId?: string;
}

export function LecturerFeedbackPage({ fixedCourseId }: LecturerFeedbackPageProps = {}) {
  const { caseId } = useParams<{ caseId?: string }>();
  const user = useAuthStore((state) => state.user);
  if (user?.role !== "LECTURER") return null;
  return (
    <LecturerFeedbackQueue
      key={JSON.stringify([user.id, caseId, fixedCourseId ?? ""])}
      principalId={user.id}
      routeCaseId={caseId}
      fixedCourseId={fixedCourseId}
    />
  );
}

function LecturerFeedbackQueue({
  principalId,
  routeCaseId,
  fixedCourseId,
}: {
  principalId: string;
  routeCaseId?: string;
  fixedCourseId?: string;
}) {
  const { t, i18n } = useTranslation();
  const { pathname, search: urlSearch, state: navigationState } = useLocation();
  const navigate = useNavigate();
  const queryCourseId = useMemo(() => {
    const raw = new URLSearchParams(urlSearch).get("courseId")?.trim();
    return raw || undefined;
  }, [urlSearch]);
  const queryCaseId = useMemo(() => {
    const raw = new URLSearchParams(urlSearch).get("caseId")?.trim();
    return raw || undefined;
  }, [urlSearch]);
  const querySubmissionId = useMemo(() => {
    const raw = new URLSearchParams(urlSearch).get("submissionId")?.trim();
    return raw || undefined;
  }, [urlSearch]);
  const [openedSubmission, setOpenedSubmission] = useState<string | null>(null);
  const persisted = getFeedbackQueueNavigation(navigationState, principalId);
  const previous = persisted && persisted.caseId === routeCaseId ? persisted : null;
  const { state: coursesState } = useLecturerCourseCases();
  const returnTarget = useRef<Pick<SubmissionReviewItem, "targetId" | "targetType"> | null>(
    previous?.returnSubmissionId
      ? { targetId: previous.returnSubmissionId, targetType: "REVIEW_STUDY" }
      : null,
  );
  const queueTable = useRef<HTMLDivElement>(null);
  const statusFilter = useRef<HTMLSelectElement>(null);
  const inspectorHeading = useRef<HTMLHeadingElement>(null);
  const queueErrorPanel = useRef<HTMLDivElement>(null);
  const inspectorOpener = useRef<string | null>(null);
  const feedbackInput = useRef<HTMLTextAreaElement>(null);
  const feedbackSubmit = useRef<HTMLButtonElement>(null);
  const suggestButton = useRef<HTMLButtonElement>(null);


  // Data states
  const [submissions, setSubmissions] = useState<SubmissionReviewItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchErrorKey, setFetchErrorKey] = useState<string | null>(null);
  const [fetchErrorCode, setFetchErrorCode] = useState<number | undefined>(undefined);
  const [reloadCounter, setReloadCounter] = useState(0);

  // Filter states
  const [search, setSearch] = useState(previous?.filters.search ?? "");
  const [course, setCourse] = useState(fixedCourseId ?? queryCourseId ?? previous?.filters.course ?? "ALL");
  const effectiveCourse = fixedCourseId ?? course;
  const [caseFilter, setCaseFilter] = useState<string>(routeCaseId ?? queryCaseId ?? "ALL");
  const [status, setStatus] = useState(previous?.filters.status ?? "ALL");
  const [learningMode, setLearningMode] = useState<"ALL" | "BRANCHING_STUDY" | "REVIEW_STUDY">(previous?.filters.learningMode ?? "ALL");
  const [sort, setSort] = useState<"NEWEST" | "OLDEST">(previous?.filters.sort ?? "NEWEST");

  // Pagination states
  const [page, setPage] = useState(previous?.page ?? 1);
  const [pageSize, setPageSize] = useState(previous?.pageSize ?? 10);

  // Selection, inline detail cache & Feedback composer states
  const [selectedItem, setSelectedItem] = useState<SubmissionReviewItem | null>(null);
  const [caseDetailsById, setCaseDetailsById] = useState<Record<string, CaseDetail>>({});
  const [reviewDetailsById, setReviewDetailsById] = useState<Record<string, ReviewStudySubmission>>({});
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>({});
  const [contextExpanded, setContextExpanded] = useState(true);
  const [feedbackText, setFeedbackText] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const suggestElapsedSeconds = useElapsedSeconds(isSuggesting);
  const [suggestMessage, setSuggestMessage] = useState<string | null>(null);
  const [suggestErrorMessage, setSuggestErrorMessage] = useState<string | null>(null);

  const filterKey = JSON.stringify([queryCaseId, queryCourseId, routeCaseId, fixedCourseId]);
  const [previousFilter, setPreviousFilter] = useState<string | null>(null);
  if (previousFilter !== filterKey) {
    setPreviousFilter(filterKey);
    if (queryCaseId && !routeCaseId) {
      if (!fixedCourseId) setCourse(queryCourseId ?? "ALL");
      setCaseFilter(queryCaseId);
      setSelectedItem((item) => item?.caseId === queryCaseId ? item : null);
      setSearch("");
      setStatus("ALL");
      setLearningMode("ALL");
      setPage(1);
    }
  }

  const writeLocked = useRef(false);
  const visiting = useRef(false);
  useEffect(() => {
    visiting.current = true;
    return () => { visiting.current = false; };
  }, []);

  const queueNavigation: FeedbackQueueNavigation = useMemo(() => ({
    principalId,
    caseId: routeCaseId,
    filters: { search, course: effectiveCourse, learningMode, status, sort },
    page,
    pageSize,
  }), [principalId, routeCaseId, search, effectiveCourse, learningMode, status, sort, page, pageSize]);

  useEffect(() => {
    if (fixedCourseId) return;
    if (JSON.stringify(navigationState) !== JSON.stringify(queueNavigation)) {
      void navigate({ pathname, search: urlSearch }, { state: queueNavigation, replace: true, preventScrollReset: true });
    }
  }, [fixedCourseId, navigate, navigationState, pathname, queueNavigation, urlSearch]);
  const [submitSuccessMessage, setSubmitSuccessMessage] = useState<string | null>(null);
  const [submitErrorMessage, setSubmitErrorMessage] = useState<string | null>(null);

  const courses = coursesState.status === "ready" ? coursesState.data.map(({ course: c }) => c) : [];
  const caseGroupByCaseId = useMemo(() => {
    const byId = new Map<string, string>();
    if (coursesState.status === "ready") {
      for (const entry of coursesState.data) {
        for (const k of entry.cases) {
          byId.set(k.id, k.caseGroupId ?? k.id);
        }
      }
    }
    return byId;
  }, [coursesState]);

  const caseOptions = useMemo(() => {
    const map = new Map<string, string>();
    if (coursesState.status === "ready") {
      const scopedEntries = coursesState.data.filter(
        (entry) => effectiveCourse === "ALL" || entry.course.id === effectiveCourse,
      );
      const sortedCases = scopedEntries
        .flatMap((entry) => entry.cases)
        .sort((a, b) => {
          const aPub = a.status === "PUBLISHED" ? 1 : 0;
          const bPub = b.status === "PUBLISHED" ? 1 : 0;
          if (bPub !== aPub) return bPub - aPub;
          return (b.version ?? 1) - (a.version ?? 1);
        });
      for (const k of sortedCases) {
        const groupKey = k.caseGroupId ?? k.id;
        if (!map.has(groupKey)) {
          map.set(groupKey, k.title);
        }
      }
    }
    for (const s of submissions) {
      if (effectiveCourse !== "ALL" && s.courseId !== effectiveCourse) continue;
      const groupKey = caseGroupByCaseId.get(s.caseId) ?? s.caseId;
      if (!map.has(groupKey)) map.set(groupKey, s.caseTitle);
    }
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [coursesState, effectiveCourse, submissions, caseGroupByCaseId]);

  const selectedCaseFilterValue = useMemo(() => {
    if (caseFilter === "ALL") return "ALL";
    return caseGroupByCaseId.get(caseFilter) ?? caseFilter;
  }, [caseFilter, caseGroupByCaseId]);

  // Fetch submissions queue
  useEffect(() => {
    let isMounted = true;

    lecturerFeedbackService
      .getQueueSubmissions({
        courseId: effectiveCourse !== "ALL" ? effectiveCourse : undefined,
        caseId: routeCaseId,
      })
      .then((data) => {
        if (isMounted) {
          setSubmissions(data);
          setSelectedItem((current) => {
            if (!current) return current;
            return data.find((item) => item.existingFeedback && isSameSubmission(item, current)) ?? current;
          });
          setFetchErrorKey(null);
          setFetchErrorCode(undefined);
          setIsLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setFetchErrorKey(mapErrorToI18nKey(err));
          setFetchErrorCode(getHttpStatus(err));
          setSubmissions([]);
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [effectiveCourse, routeCaseId, reloadCounter]);

  // A submission deep link opens once. Closing the inspector must keep it closed.
  const linkedItem = !isLoading && querySubmissionId && querySubmissionId !== openedSubmission
    ? submissions.find((s) => s.targetId === querySubmissionId && (effectiveCourse === "ALL" || s.courseId === effectiveCourse))
    : undefined;
  if (!querySubmissionId && openedSubmission) setOpenedSubmission(null);
  if (linkedItem) {
    setOpenedSubmission(linkedItem.targetId);
    setSelectedItem(linkedItem);
    setFeedbackText(linkedItem.existingFeedback?.feedbackText || "");
    setValidationError(null);
    setSubmitSuccessMessage(null);
    setSubmitErrorMessage(null);
    setSuggestMessage(null);
    setSuggestErrorMessage(null);
  }
  useEffect(() => {
    if (openedSubmission && selectedItem?.targetId === openedSubmission) inspectorOpener.current = openedSubmission;
  }, [openedSubmission, selectedItem]);

  // Load full CaseDetail (for REVIEW_STUDY prompt/context & BRANCHING_STUDY pivotal/options/consequence)
  // and freshest ReviewStudySubmission detail inline without leaving Master-Detail workspace.
  useEffect(() => {
    if (!selectedItem) return;
    let cancelled = false;
    const targetCaseId = selectedItem.caseId;
    const targetSubmissionId = selectedItem.targetId;
    const isReview = selectedItem.targetType === "REVIEW_STUDY";

    if (!caseDetailsById[targetCaseId]) {
      caseService
        .getCaseById(targetCaseId)
        .then((detail) => {
          if (!cancelled) {
            setCaseDetailsById((prev) => ({ ...prev, [targetCaseId]: detail }));
          }
        })
        .catch(() => undefined);
    }

    if (isReview && !reviewDetailsById[targetSubmissionId]) {
      lecturerFeedbackService
        .getSubmissionDetail(targetSubmissionId)
        .then((sub) => {
          if (!cancelled) {
            setReviewDetailsById((prev) => ({ ...prev, [targetSubmissionId]: sub }));
          }
        })
        .catch(() => undefined);
    }

    return () => {
      cancelled = true;
    };
  }, [selectedItem, caseDetailsById, reviewDetailsById]);

  const handleRetry = () => {
    if (isLoading) return;
    setIsLoading(true);
    setReloadCounter((prev) => prev + 1);
  };

  const caseScopedSubmissions = useMemo(() => {
    if (routeCaseId || selectedCaseFilterValue === "ALL") return submissions;
    return submissions.filter((s) => {
      const groupKey = caseGroupByCaseId.get(s.caseId) ?? s.caseId;
      return groupKey === selectedCaseFilterValue || s.caseId === caseFilter;
    });
  }, [submissions, routeCaseId, selectedCaseFilterValue, caseFilter, caseGroupByCaseId]);

  // Compute metrics dynamically from loaded submissions
  const unknown = t("g4.common.unknownValue");
  const metrics = useMemo(() => {
    const hasData = caseScopedSubmissions.length > 0;
    const total = isLoading ? unknown : hasData ? String(caseScopedSubmissions.length) : unknown;
    const pending = isLoading
      ? unknown
      : hasData
        ? String(caseScopedSubmissions.filter((s) => !s.existingFeedback).length)
        : unknown;
    const reviewed = isLoading
      ? unknown
      : hasData
        ? String(caseScopedSubmissions.filter((s) => Boolean(s.existingFeedback)).length)
        : unknown;
    const uniqueCases = isLoading
      ? unknown
      : hasData
        ? String(new Set(caseScopedSubmissions.map((s) => caseGroupByCaseId.get(s.caseId) ?? s.caseId)).size)
        : unknown;

    return [
      { icon: FileCheck2, stroke: 1.7, label: t("g4.queue.metrics.total"), value: total },
      { icon: Clock, stroke: 1.51, label: t("g4.queue.metrics.pending"), value: pending },
      { icon: CircleCheck, stroke: 0.85, label: t("g4.queue.metrics.reviewed"), value: reviewed },
      { icon: GitBranch, stroke: 1.5, label: t("g4.queue.metrics.cases"), value: uniqueCases },
    ];
  }, [caseScopedSubmissions, isLoading, unknown, t, caseGroupByCaseId]);

  // Pending count from loaded items for status filter label
  const pendingCount = useMemo(() => countPendingSubmissions(caseScopedSubmissions), [caseScopedSubmissions]);

  // Dynamic status options showing pending count from loaded items
  const statusOptions = useMemo(() => {
    return [
      {
        value: "ALL",
        label: t("g4.queue.status.all"),
      },
      { value: "PENDING", label: `${t("g4.queue.status.pending")} (${pendingCount})` },
      { value: "REVIEWED", label: t("g4.queue.status.reviewed") },
      { value: "REFLECTED", label: t("g4.queue.status.reflected") },
    ];
  }, [pendingCount, t]);

  // Filtered and sorted submissions
  const filteredSubmissions = useMemo(() => {
    return filterSubmissions(caseScopedSubmissions, {
      search,
      course: effectiveCourse,
      learningMode,
      status,
      sort,
    });
  }, [caseScopedSubmissions, search, effectiveCourse, learningMode, status, sort]);

  const [expandedStudent, setExpandedStudent] = useState<string | null>(null);
  const students = useMemo(
    () => groupStudentSubmissions(filteredSubmissions, sort),
    [filteredSubmissions, sort],
  );
  const pageCount = Math.max(1, Math.ceil(students.length / pageSize));
  const visiblePage = Math.min(page, pageCount);
  const start = (visiblePage - 1) * pageSize;
  const pageStudents = students.slice(start, start + pageSize);
  const paginatedSubmissions = pageStudents.flatMap((group) =>
    group[0].studentId === expandedStudent ? group : [group[0]],
  );

  const selectedId = selectedItem?.targetId;
  useLayoutEffect(() => {
    if (selectedId) inspectorHeading.current?.focus();
  }, [selectedId]);

  const focusQueue = () => {
    const target = returnTarget.current;
    returnTarget.current = null;
    const rowIndex = target ? paginatedSubmissions.findIndex(
      (item) => item.targetType === target.targetType && item.targetId === target.targetId,
    ) : -1;
    const reviewAction = queueTable.current?.querySelector("tbody")?.rows[rowIndex]?.querySelector<HTMLButtonElement>("td:last-child button");
    (reviewAction ?? statusFilter.current)?.focus();
  };

  const restoreWorkspaceFocus = (previousFocus: HTMLElement) => {
    // The committed view determines where keyboard navigation can resume.
    const composer =
      (previousFocus === feedbackSubmit.current && feedbackSubmit.current?.disabled) ||
      (previousFocus === suggestButton.current && suggestButton.current?.disabled)
        ? feedbackInput.current
        : null;
    const target = queueErrorPanel.current ?? composer ?? inspectorHeading.current;
    if (target) target.focus();
    else focusQueue();
  };

  useLayoutEffect(() => {
    if (!returnTarget.current || isLoading || selectedId) return;
    if (document.activeElement === document.body) focusQueue();
    else returnTarget.current = null;
  });

  // Select item for inline Master-Detail inspection & feedback (both REVIEW_STUDY and BRANCHING_STUDY)
  const handleSelectItem = (item: SubmissionReviewItem) => {
    if (writeLocked.current) return;
    if (!selectedItem) inspectorOpener.current = item.targetId;
    setSelectedItem(item);
    setExpandedSteps({});
    setFeedbackText(item.existingFeedback?.feedbackText || "");
    setValidationError(null);
    setSubmitSuccessMessage(null);
    setSubmitErrorMessage(null);
    setSuggestMessage(null);
    setSuggestErrorMessage(null);
  };

  const closeInspector = () => {
    if (writeLocked.current) return;
    if (inspectorOpener.current && selectedItem) {
      returnTarget.current = { targetId: inspectorOpener.current, targetType: selectedItem.targetType };
    }
    setSelectedItem(null);
  };

  // Submit qualitative feedback
  const handleSubmitFeedback = async () => {
    if (!selectedItem || selectedItem.existingFeedback || writeLocked.current || isLoading) return;
    const target = selectedItem;
    const trimmed = feedbackText.trim();
    if (trimmed.length < FEEDBACK_MIN_LENGTH || trimmed.length > FEEDBACK_MAX_LENGTH) {
      setValidationError(t("g4.detail.feedbackLength", { min: FEEDBACK_MIN_LENGTH, max: FEEDBACK_MAX_LENGTH }));
      return;
    }
    const isActive = () => visiting.current && useAuthStore.getState().user?.id === principalId &&
      useAuthStore.getState().user?.role === "LECTURER";
    const matchesTarget = (item: SubmissionReviewItem) => isSameSubmission(item, target);
    const isReviewTarget = target.targetType === "REVIEW_STUDY";
    writeLocked.current = true;
    setIsSubmitting(true);
    setSubmitErrorMessage(null);
    setSubmitSuccessMessage(null);

    try {
      try {
        const feedback = await lecturerFeedbackService.submitFeedback(
          isReviewTarget
            ? { reviewSubmissionId: target.targetId, feedbackText: trimmed }
            : { branchingAttemptId: target.targetId, feedbackText: trimmed },
        );
        if (!isActive()) return;
        const targetMatchesResponse = isReviewTarget
          ? feedback.reviewSubmissionId === target.targetId && feedback.branchingAttemptId === null
          : feedback.branchingAttemptId === target.targetId && feedback.reviewSubmissionId === null;
        if (targetMatchesResponse && feedback.lecturerId === principalId) {
          const updatedItem: SubmissionReviewItem = {
            ...target,
            feedbackStatus: "REVIEWED",
            ...(isReviewTarget && target.submissionStatus !== "REFLECTED"
              ? { submissionStatus: "REVIEWED" }
              : {}),
            existingFeedback: feedback,
          };
          setSelectedItem(updatedItem);
          setSubmissions((items) => items.map((item) => (matchesTarget(item) ? updatedItem : item)));
          setSubmitSuccessMessage(t("g4.queue.inspector.feedbackSuccess"));
          setFeedbackText("");
        }
      } catch (error) {
        if (!isActive()) return;
        const errorKey = mapErrorToI18nKey(error);
        setSubmitErrorMessage(t("g4.queue.inspector.feedbackFailed", { error: t(errorKey) }));
        if (getHttpStatus(error) !== 409) return;
      }

      try {
        const refreshed = await lecturerFeedbackService.getQueueSubmissions({
          courseId: effectiveCourse !== "ALL" ? effectiveCourse : undefined,
          caseId: routeCaseId,
        });
        if (!isActive()) return;
        setSubmissions(refreshed);
        const updatedItem = refreshed.find(matchesTarget);
        if (updatedItem?.existingFeedback) setSelectedItem(updatedItem);
      } catch {
        if (isActive()) handleRetry();
      }
    } finally {
      writeLocked.current = false;
      if (isActive()) setIsSubmitting(false);
    }
  };

  // Suggest qualitative AI draft without auto-saving
  const handleSuggestFeedback = async () => {
    if (!selectedItem || selectedItem.existingFeedback || writeLocked.current || isSuggesting || isSubmitting) return;
    const target = selectedItem;
    const isActive = () =>
      visiting.current &&
      useAuthStore.getState().user?.id === principalId &&
      useAuthStore.getState().user?.role === "LECTURER";
    setIsSuggesting(true);
    setSuggestMessage(null);
    setSuggestErrorMessage(null);
    setValidationError(null);
    try {
      const locale = i18n.language?.toLowerCase().startsWith("en") ? "en" : "vi";
      const draft = await lecturerFeedbackService.suggestFeedback({
        ...(target.targetType === "BRANCHING_STUDY"
          ? { branchingAttemptId: target.targetId }
          : { reviewSubmissionId: target.targetId }),
        lecturerGuidance: feedbackText.trim() || undefined,
        locale,
      });
      if (!isActive()) return;
      setFeedbackText(draft.suggestedText);
      setSuggestMessage(t("g4.aiSuggest.draftReady"));
      queueMicrotask(() => feedbackInput.current?.focus());
    } catch (error) {
      if (!isActive()) return;
      const status = getHttpStatus(error);
      const errKey =
        status === 504
          ? "g4.aiSuggest.failedTimeout"
          : status === 422
            ? "g4.aiSuggest.failedPolicy"
            : "g4.aiSuggest.failedGeneric";
      setSuggestErrorMessage(t(errKey));
      queueMicrotask(() => (feedbackInput.current ?? suggestButton.current)?.focus());
    } finally {
      if (isActive()) setIsSuggesting(false);
    }
  };

  const queueLoadTitle = t("g4.queue.errors.loadTitle");
  const isRetryingQueue = Boolean(fetchErrorKey && isLoading);
  const savedMessage = selectedItem ? submitSuccessMessage : null;
  const queueStatusMessage = isLoading && (selectedItem || fetchErrorKey)
    ? t("states.loading.label")
    : !fetchErrorKey && (savedMessage ||
      (isSubmitting && !submitErrorMessage ? t("g4.queue.inspector.submittingFeedback") : null));

  return (
    <div className="flex flex-col gap-5">
      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((m) => (
          <MetricCard
            key={m.label}
            variant="inline"
            icon={m.icon}
            iconStrokeWidth={m.stroke}
            label={m.label}
            value={m.value}
          />
        ))}
      </div>

      {/* Main Workspace */}
      <WorkspaceFocus label={t("g4.queue.listLabel")} restoreFocus={restoreWorkspaceFocus}>
        <SectionHeading
          title={t("shell.titles.feedbackQueue")}
          count={!isLoading && !fetchErrorKey ? filteredSubmissions.length : undefined}
        />

        {/* Toolbar with Search and Filters */}
        <div className="grid min-w-0 gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            {!fixedCourseId && (
              <CourseQuickSwitcher
                courseId={effectiveCourse === "ALL" ? "" : effectiveCourse}
                courses={courses}
                allowAllCourses
                allCoursesLabel={t("g4.queue.allCourses")}
                onSelectCourse={(nextId) => {
                  if (writeLocked.current) return;
                  setSelectedItem(null);
                  setCourse(nextId || "ALL");
                  if (!routeCaseId) setCaseFilter("ALL");
                  setPage(1);
                  setIsLoading(true);
                  setFetchErrorKey(null);
                  setFetchErrorCode(undefined);
                }}
              />
            )}
            <SearchField
              label={t("g4.queue.searchLabel")}
              placeholder={t("g4.queue.searchPlaceholder")}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full sm:w-[260px]"
            />
          </div>
          <div className={routeCaseId
            ? "grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3"
            : "grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_auto_auto_auto]"}>
            {!routeCaseId && (
              <FilterControl
                label={t("g4.queue.caseFilter")}
                value={selectedCaseFilterValue}
                onChange={(e) => {
                  if (writeLocked.current) return;
                  setSelectedItem(null);
                  setCaseFilter(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: "ALL", label: t("g4.queue.allCases") },
                  ...caseOptions,
                ]}
              />
            )}
            <FilterControl
              label={t("g4.queue.modeFilter")}
              value={learningMode}
              onChange={(e) => {
                setLearningMode(e.target.value as "ALL" | "BRANCHING_STUDY" | "REVIEW_STUDY");
                setPage(1);
              }}
              options={[
                { value: "ALL", label: t("g4.queue.allModes") },
                { value: "BRANCHING_STUDY", label: t("g4.queue.modes.branching") },
                { value: "REVIEW_STUDY", label: t("g4.queue.modes.review") },
              ]}
            />
            <FilterControl
              ref={statusFilter}
              label={t("g4.queue.statusFilter")}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              options={statusOptions}
            />
            <FilterControl
              label={t("g4.queue.sortLabel")}
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as "NEWEST" | "OLDEST");
                setPage(1);
              }}
              options={[
                { value: "NEWEST", label: t("g4.queue.sort.newest") },
                { value: "OLDEST", label: t("g4.queue.sort.oldest") },
              ]}
            />
          </div>
        </div>

        <div role="status" className="sr-only">{queueStatusMessage}</div>
        {/* Keep the Retry button mounted while its request is pending. */}
        {fetchErrorKey ? (
          <div
            key="error"
            ref={queueErrorPanel}
            role="group"
            aria-label={queueLoadTitle}
            aria-busy={isRetryingQueue || undefined}
            tabIndex={-1}
            className={cx("flex flex-1 items-center justify-center py-12", FOCUS_RING)}
          >
            <ErrorState
              framed={false}
              title={queueLoadTitle}
              description={isRetryingQueue ? "" : [savedMessage, t(fetchErrorKey)].filter(Boolean).join(" ")}
              errorCode={fetchErrorCode}
              onRetry={handleRetry}
            />
          </div>
        ) : selectedItem ? (
          <div key="inspector" className="flex flex-1 gap-5 overflow-hidden">
            {/* Master List (360px left column) */}
            <div className="hidden w-[320px] shrink-0 flex-col overflow-hidden rounded-eb-lg border border-line bg-canvas/40 xl:flex 2xl:w-[360px]">
              <div className="flex items-center justify-between border-b border-line bg-canvas px-4 py-2.5">
                <span className="text-[12px] font-medium text-ink-secondary">
                  {t("g4.queue.listLabel")} ({filteredSubmissions.length})
                </span>
              </div>
              <div className="flex-1 overflow-y-auto">
                <SubmissionReviewList
                  items={filteredSubmissions}
                  selectedId={selectedItem.targetId}
                  onSelectItem={handleSelectItem}
                  isLoading={isLoading}
                  compact={true}
                />
              </div>
            </div>

            {/* Submission Inspection & Feedback Composer (Right column) */}
            <div className="flex min-w-0 flex-1 flex-col overflow-y-auto rounded-eb-lg border border-line bg-surface p-4 sm:p-5">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-line pb-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-selected text-link">
                      <User size={18} />
                    </div>
                    <div>
                      <h2
                        ref={inspectorHeading}
                        tabIndex={-1}
                        className={cx("text-[16px] font-medium text-ink", FOCUS_RING)}
                      >
                        {selectedItem.studentName}
                      </h2>
                      {selectedItem.studentEmail && (
                        <p className="text-[12px] text-ink-secondary">
                          {selectedItem.studentEmail}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5 pt-1.5 text-[12px] text-ink-secondary">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cx(
                          "inline-flex items-center gap-1 rounded-eb-sm px-2 py-0.5 text-[12px] font-medium",
                          selectedItem.targetType === "REVIEW_STUDY"
                            ? "border border-selected bg-selected text-link"
                            : "border border-primary/20 bg-primary/10 text-primary",
                        )}
                      >
                        {selectedItem.targetType === "REVIEW_STUDY" ? (
                          <>
                            <FileCheck2 size={12} />
                            <span>{t("g4.queue.modes.review")}</span>
                          </>
                        ) : (
                          <>
                            <GitBranch size={12} />
                            <span>
                              {selectedItem.attemptNumber
                                ? `${t("g4.queue.modes.branching")} · ${t("g5.common.attemptN", { n: selectedItem.attemptNumber })}`
                                : t("g4.queue.modes.branching")}
                            </span>
                          </>
                        )}
                      </span>
                      {selectedItem.isLate && (
                        <span className="inline-flex items-center rounded-full bg-warning-bg px-2 py-0.5 text-[12px] leading-4 font-medium whitespace-nowrap text-warning-text">
                          {t("g4.queue.badges.late")}
                        </span>
                      )}
                    </div>
                    <p className="text-[13px] leading-5 font-medium text-ink">{selectedItem.caseTitle}</p>
                    <p className="text-[12px] leading-4 text-ink-secondary">
                      {[
                        selectedItem.courseCode,
                        selectedItem.courseName,
                        selectedItem.submittedAt ? formatDateTime(new Date(selectedItem.submittedAt)) : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  leadingIcon={X}
                  aria-disabled={isSubmitting || undefined}
                  onClick={closeInspector}
                  className="shrink-0 whitespace-nowrap text-ink-secondary hover:text-ink aria-disabled:cursor-not-allowed aria-disabled:text-ink-muted aria-disabled:hover:bg-transparent"
                  aria-label={t("g4.queue.inspector.close")}
                >
                  {t("g4.queue.inspector.close")}
                </Button>
              </div>

              {/* Student Work Section */}
              <div className="flex flex-col gap-4 py-5">
                <h3 className="text-[14px] font-medium text-ink">
                  {t("g4.queue.inspector.submissionDetails")}
                </h3>

                {selectedItem.targetType === "REVIEW_STUDY" ? (
                  (() => {
                    const activeCaseDetail = caseDetailsById[selectedItem.caseId];
                    const activeReviewDetail = reviewDetailsById[selectedItem.targetId];
                    const analysisText = activeReviewDetail?.studentAnalysis ?? selectedItem.studentAnalysis;
                    const solutionText = activeReviewDetail?.proposedSolution ?? selectedItem.proposedSolution;
                    const reasoningText = activeReviewDetail?.reasoningText ?? selectedItem.reasoningText;
                    const reflectionText = activeReviewDetail?.reflectionText ?? selectedItem.reflectionText;
                    const hasPromptContext = Boolean(
                      activeCaseDetail?.problemText || activeCaseDetail?.contextText || activeCaseDetail?.description,
                    );

                    return (
                      <div className="flex flex-col gap-4">
                        {hasPromptContext && (
                          <div className="rounded-eb-lg border border-selected bg-canvas/80 p-3.5">
                            <button
                              type="button"
                              aria-expanded={contextExpanded}
                              onClick={() => setContextExpanded((prev) => !prev)}
                              className={cx(
                                "flex w-full cursor-pointer items-center justify-between gap-2 text-left text-[13px] leading-5 font-semibold text-primary",
                                FOCUS_RING,
                              )}
                            >
                              <span>{t("g4.detail.caseContext")}</span>
                              {contextExpanded ? (
                                <ChevronUp size={15} aria-hidden="true" />
                              ) : (
                                <ChevronDown size={15} aria-hidden="true" />
                              )}
                            </button>
                            {contextExpanded && (
                              <div className="mt-3 flex flex-col gap-3 border-t border-line-soft pt-3 text-[13.5px] leading-6 text-ink">
                                {activeCaseDetail?.problemText && (
                                  <div className="flex flex-col gap-1">
                                    <span className="text-[12px] leading-4 font-semibold text-ink-secondary">
                                      {t("g4.detail.caseProblem")}
                                    </span>
                                    <p className="whitespace-pre-line">{activeCaseDetail.problemText}</p>
                                  </div>
                                )}
                                {activeCaseDetail?.contextText && (
                                  <div className="flex flex-col gap-1">
                                    <span className="text-[12px] leading-4 font-semibold text-ink-secondary">
                                      {t("g5.reviewStudy.contextTitle")}
                                    </span>
                                    <p className="whitespace-pre-line text-ink-secondary">
                                      {activeCaseDetail.contextText}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {/* 1. Situation Analysis */}
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[12px] font-medium text-ink-secondary">
                            {t("g4.queue.inspector.analysisTitle")}
                          </span>
                          <div className="whitespace-pre-wrap rounded-eb-md border border-line bg-canvas/60 p-3.5 text-[14px] leading-6 text-ink">
                            {analysisText?.trim() ? (
                              analysisText
                            ) : (
                              <span className="italic text-ink-muted">
                                {t("g4.queue.inspector.emptyAnalysis")}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* 2. Proposed Solution */}
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[12px] font-medium text-ink-secondary">
                            {t("g4.queue.inspector.solutionTitle")}
                          </span>
                          <div className="whitespace-pre-wrap rounded-eb-md border border-line bg-canvas/60 p-3.5 text-[14px] leading-6 text-ink">
                            {solutionText?.trim() ? (
                              solutionText
                            ) : (
                              <span className="italic text-ink-muted">—</span>
                            )}
                          </div>
                        </div>

                        {/* 3. Supporting Reasoning */}
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[12px] font-medium text-ink-secondary">
                            {t("g4.queue.inspector.reasoningTitle")}
                          </span>
                          <div className="whitespace-pre-wrap rounded-eb-md border border-line bg-canvas/60 p-3.5 text-[14px] leading-6 text-ink">
                            {reasoningText?.trim() ? (
                              reasoningText
                            ) : (
                              <span className="italic text-ink-muted">—</span>
                            )}
                          </div>
                        </div>

                        {/* 4. Post-Activity Reflection */}
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[12px] font-medium text-ink-secondary">
                            {t("g4.queue.inspector.reflectionTitle")}
                          </span>
                          <div className="whitespace-pre-wrap rounded-eb-md border border-line bg-canvas/60 p-3.5 text-[14px] leading-6 text-ink">
                            {reflectionText?.trim() ? (
                              reflectionText
                            ) : (
                              <span className="italic text-ink-muted">
                                {t("g4.queue.inspector.emptyReflection")}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <div className="flex flex-col gap-4">
                    {/* Journey Details */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[12px] font-medium text-ink-secondary">
                        {t("g4.queue.inspector.journeyTitle")}
                      </span>
                      <div className="flex flex-wrap items-center gap-4 rounded-eb-md border border-line bg-canvas/60 p-3 text-[13px] text-ink">
                        {selectedItem.attemptNumber !== undefined && (
                          <span>
                            {t("g4.queue.inspector.attemptNumber", {
                              n: selectedItem.attemptNumber,
                            })}
                          </span>
                        )}
                        <span>
                          {t("g4.queue.inspector.stepsCount", {
                            count: selectedItem.steps?.length ?? selectedItem.stepsCount ?? 0,
                          })}
                        </span>
                        {selectedItem.outcomeSituation && (
                          <span className="font-medium text-primary">
                            {t("g4.queue.inspector.outcome")}: {selectedItem.outcomeSituation}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Journey Steps in Order with Pivotal Indicator & Expandable Options/Consequences */}
                    <div className="flex flex-col gap-3">
                      {selectedItem.steps && selectedItem.steps.length > 0 ? (
                        selectedItem.steps.map((step, idx) => {
                          const activeCaseDetail = caseDetailsById[selectedItem.caseId];
                          const matchedNode = activeCaseDetail?.nodes.find((n) => n.id === step.nodeId);
                          const isPivotal = Boolean(matchedNode?.isPivotal);
                          const stepKey = step.nodeId || String(idx);
                          const isStepExpanded = Boolean(expandedSteps[stepKey]);
                          const letter =
                            typeof step.selectedOptionIndex === "number" && step.selectedOptionIndex >= 0
                              ? optionLetterAt(step.selectedOptionIndex)
                              : resolveNodeOptionLetter(matchedNode?.options, null, step.selectedOptionText);
                          const cleaned = cleanOptionContent(step.selectedOptionText, letter ?? undefined);
                          const matchedOption =
                            matchedNode?.options.find((opt, optIdx) =>
                              typeof step.selectedOptionIndex === "number" && step.selectedOptionIndex >= 0
                                ? (opt.optionIndex ?? optIdx) === step.selectedOptionIndex
                                : cleanOptionContent(opt.text, optionLetterAt(optIdx) ?? undefined) === cleaned ||
                                  opt.text === step.selectedOptionText,
                            ) ?? null;

                          return (
                            <div
                              key={stepKey}
                              className={cx(
                                "flex flex-col gap-2.5 rounded-eb-md border p-3.5",
                                isPivotal ? "border-primary/35 bg-selected/25" : "border-line bg-canvas/40",
                              )}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[12px] font-semibold text-primary">
                                    {t("g4.queue.inspector.stepNumber", { n: idx + 1 })}
                                  </span>
                                  {isPivotal && (
                                    <StatusPill tone="info" size="xs">
                                      {t("caseReview.branching.pivotalBadge")}
                                    </StatusPill>
                                  )}
                                </div>
                                {matchedNode && matchedNode.options.length > 0 && (
                                  <button
                                    type="button"
                                    aria-expanded={isStepExpanded}
                                    onClick={() =>
                                      setExpandedSteps((prev) => ({ ...prev, [stepKey]: !prev[stepKey] }))
                                    }
                                    className={cx(
                                      "inline-flex cursor-pointer items-center gap-1 rounded-eb-sm px-2 py-0.5 text-[12px] leading-4 font-medium text-link hover:bg-selected/70",
                                      FOCUS_RING,
                                    )}
                                  >
                                    <span>
                                      {t("g3.editor.options", { count: matchedNode.options.length })}
                                    </span>
                                    {isStepExpanded ? (
                                      <ChevronUp size={13} aria-hidden="true" />
                                    ) : (
                                      <ChevronDown size={13} aria-hidden="true" />
                                    )}
                                  </button>
                                )}
                              </div>

                              {/* Situation */}
                              <div className="text-[13.5px] leading-5 text-ink">
                                <span className="font-medium text-ink-secondary">
                                  {t("g4.queue.inspector.situation")}:{" "}
                                </span>
                                <span>{step.situation}</span>
                              </div>

                              {/* Chosen Option */}
                              <div className="flex flex-col gap-1.5">
                                <span className="text-[12px] font-medium text-ink-secondary">
                                  {t("g4.queue.inspector.selectedOption")}
                                </span>
                                {letter ? (
                                  <OptionCard optionKey={letter} confirmed interactive={false} size="sm">
                                    {cleaned}
                                  </OptionCard>
                                ) : (
                                  <div className="rounded-eb-md border border-primary bg-selected px-3 py-2 text-[13px] leading-5 font-medium text-ink">
                                    {cleaned}
                                  </div>
                                )}
                              </div>

                              {/* Selected Consequence (always shown calmly when available, plus full alternative options when expanded) */}
                              {matchedOption?.consequence && (
                                <div className="rounded-eb-md border border-line-soft bg-surface px-3 py-2 text-[12.5px] leading-5 text-ink-secondary">
                                  <span className="font-semibold text-ink">
                                    {t("caseReview.branching.consequence")}:{" "}
                                  </span>
                                  <span>{matchedOption.consequence}</span>
                                </div>
                              )}

                              {isStepExpanded && matchedNode && matchedNode.options.length > 0 && (
                                <div className="flex flex-col gap-2 rounded-eb-md border border-line-soft bg-surface p-3">
                                  <span className="text-[12px] leading-4 font-semibold text-ink-secondary">
                                    {t("g3.editor.options", { count: matchedNode.options.length })}
                                  </span>
                                  <div className="flex flex-col gap-2">
                                    {matchedNode.options.map((opt, optIdx) => {
                                      const optKey = optionLetterAt(opt.optionIndex ?? optIdx) ?? "A";
                                      const isSelectedOpt = matchedOption?.id === opt.id;
                                      return (
                                        <div
                                          key={opt.id}
                                          className={cx(
                                            "flex flex-col gap-1 rounded-eb-md border p-2.5 text-[12.5px] leading-5",
                                            isSelectedOpt
                                              ? "border-primary/40 bg-selected/45"
                                              : "border-line-soft bg-canvas/60",
                                          )}
                                        >
                                          <OptionCard
                                            optionKey={optKey}
                                            confirmed={isSelectedOpt}
                                            interactive={false}
                                            size="sm"
                                          >
                                            {cleanOptionContent(opt.text, optKey)}
                                          </OptionCard>
                                          {opt.consequence && (
                                            <p className="pl-1 text-[12px] leading-4 text-ink-secondary">
                                              <span className="font-medium text-ink">
                                                {t("caseReview.branching.consequence")}:{" "}
                                              </span>
                                              {opt.consequence}
                                            </p>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {/* Retrospective Reasoning */}
                              <div className="flex flex-col gap-1 pt-1">
                                <span className="text-[12px] font-medium text-ink-secondary">
                                  {t("g4.queue.inspector.stepReasoningTitle")}
                                </span>
                                <div className="whitespace-pre-wrap rounded-eb-sm border border-line/80 bg-surface p-2.5 text-[13px] leading-5 text-ink">
                                  {step.reasoningText && step.reasoningText.trim() ? (
                                    step.reasoningText
                                  ) : (
                                    <span className="italic text-ink-muted">
                                      {t("g4.queue.inspector.emptyStepReasoning")}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="rounded-eb-md border border-line bg-canvas/40 p-3 text-[13px] text-ink-muted italic">
                          {t("g4.queue.inspector.emptySteps")}
                        </div>
                      )}
                    </div>

                    {/* Post-Journey Reflection */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[12px] font-medium text-ink-secondary">
                        {t("g4.queue.inspector.reflectionTitle")}
                      </span>
                      <div className="rounded-eb-md border border-line bg-canvas/60 p-3.5 text-[14px] leading-5 text-ink">
                        {selectedItem.reflectionText || (
                          <span className="italic text-ink-muted">
                            {t("g4.queue.inspector.emptyReflection")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Qualitative Feedback Composer */}
              <div className="flex flex-col gap-3.5 rounded-eb-lg border border-line bg-surface-muted/50 p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <UserCheck size={18} className="text-primary" />
                    <h3 className="text-[15px] font-medium text-ink">
                      {t("g4.queue.inspector.composerTitle")}
                    </h3>
                  </div>
                  {selectedItem.feedbackStatus === "REVIEWED" && (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-selected px-2.5 py-0.5 text-[12px] leading-4 font-medium whitespace-nowrap text-link">
                      {t("g4.queue.badges.reviewed")}
                    </span>
                  )}
                </div>

                <p className="text-[12px] leading-4 text-ink-secondary">
                  {t("g4.queue.inspector.composerNotice")}
                </p>

                {/* When existingFeedback is present, show read-only card and hide composer */}
                {selectedItem.existingFeedback ? (
                  <div className="flex flex-col gap-2 rounded-eb-md border border-line bg-surface p-4 text-[13px] leading-5">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-medium text-ink-secondary">
                        {t("g4.queue.inspector.previousFeedback")}
                      </span>
                      {selectedItem.existingFeedback.createdAt && (
                        <span className="text-[12px] text-ink-secondary">
                          {t("g4.queue.inspector.sentAt", {
                            time: formatDateTime(new Date(selectedItem.existingFeedback.createdAt)),
                          })}
                        </span>
                      )}
                    </div>
                    <p className="whitespace-pre-wrap rounded-eb-sm bg-canvas/60 p-3 text-ink">
                      {selectedItem.existingFeedback.feedbackText}
                    </p>
                    <p className="text-[12px] text-ink-secondary italic">
                      {t("g4.queue.inspector.alreadyReviewedNotice")}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-eb-md bg-canvas px-3 py-2.5">
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <AiOriginBadge type="assisted" className="shrink-0 whitespace-nowrap">
                          {t("g5.common.aiAssisted")}
                        </AiOriginBadge>
                        <span className="text-[12px] leading-4 text-ink-secondary">
                          {t("g4.aiSuggest.zeroGradingHint")}
                        </span>
                      </div>
                      <Button
                        ref={suggestButton}
                        variant="secondary"
                        size="sm"
                        disabled={isSuggesting || isSubmitting}
                        onClick={() => void handleSuggestFeedback()}
                      >
                        {isSuggesting
                          ? `${t("g4.aiSuggest.generating")} (${suggestElapsedSeconds}s)`
                          : t("g4.aiSuggest.button")}
                      </Button>
                    </div>

                    {suggestMessage && (
                      <p role="status" className="text-[12px] leading-4 text-link">
                        {suggestMessage}
                      </p>
                    )}
                    {suggestErrorMessage && (
                      <p role="alert" className="text-[12px] leading-4 text-error-text">
                        {suggestErrorMessage}
                      </p>
                    )}

                    {/* Feedback Input Field */}
                    <Field
                      ref={feedbackInput}
                      multiline
                      rows={4}
                      label={t("g4.queue.inspector.feedbackLabel")}
                      placeholder={t("g4.queue.inspector.feedbackPlaceholder")}
                      value={feedbackText}
                      disabled={isSuggesting}
                      onChange={(e) => {
                        setFeedbackText(e.target.value);
                        if (validationError) setValidationError(null);
                      }}
                      helper={`${feedbackText.length} / ${FEEDBACK_MAX_LENGTH}`}
                      error={validationError}
                      maxLength={FEEDBACK_MAX_LENGTH}
                    />

                    {/* Calm Qualitative & One-Send Notice + Submit Button */}
                    <NoticeBanner tone="info" compact>
                      {t("g4.detail.oneSendNotice")}
                    </NoticeBanner>

                    <div className="flex justify-end pt-1">
                      <Button
                        ref={feedbackSubmit}
                        variant="primary"
                        size="md"
                        onClick={handleSubmitFeedback}
                        disabled={
                          isSubmitting ||
                          isSuggesting ||
                          isLoading ||
                          feedbackText.trim().length < FEEDBACK_MIN_LENGTH
                        }
                        leadingIcon={MessageSquareText}
                      >
                        {isSubmitting ? t("g4.queue.inspector.submittingFeedback") : t("g4.queue.inspector.submitFeedback")}
                      </Button>
                    </div>
                  </>
                )}

                {submitSuccessMessage && (
                  <div className="flex items-center gap-2 rounded-eb-md border border-success-border bg-success-bg p-3 text-[13px] text-success-text">
                    <CheckCircle2 aria-hidden="true" size={16} className="shrink-0 text-success" />
                    <span>{submitSuccessMessage}</span>
                  </div>
                )}
                <div
                  role="alert"
                  className={submitErrorMessage
                    ? "flex items-center gap-2 rounded-eb-md border border-error-border bg-error-bg p-3 text-[13px] text-error-text"
                    : "sr-only"}
                >
                  {submitErrorMessage && (
                    <>
                      <AlertCircle aria-hidden="true" size={16} className="shrink-0 text-error" />
                      <span>{submitErrorMessage}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Full Table View (Figma 04.1) */
          <div key="queue" ref={queueTable} className="flex flex-1 flex-col gap-4">
            <SubmissionReviewList
              items={paginatedSubmissions}
              historyCounts={new Map(pageStudents.map((group) => [group[0], group.length]))}
              expandedStudent={expandedStudent}
              onToggleHistory={(id) => setExpandedStudent(id === expandedStudent ? null : id)}
              onSelectItem={handleSelectItem}
              isLoading={isLoading}
              compact={false}
            />
            {!isLoading && filteredSubmissions.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <ResultCount
                  leadingLabel={t("g4.queue.pagination.showing")}
                  trailingLabel={t("g4.queue.pagination.ofTotal", { count: students.length })}
                  shownCount={pageStudents.length}
                  pageSize={pageSize}
                  pageSizeOptions={[10, 20, 50]}
                  onPageSizeChange={(size) => {
                    setPageSize(size);
                    setPage(1);
                  }}
                  pageSizeLabel={t("g4.queue.pagination.pageSize")}
                />
                <Pagination
                  className="shrink-0"
                  page={visiblePage}
                  pageCount={pageCount}
                  onPageChange={setPage}
                  labels={{
                    nav: t("g4.queue.pagination.nav"),
                    previous: t("g4.queue.pagination.previous"),
                    next: t("g4.queue.pagination.next"),
                    page: (n) => t("g4.queue.pagination.pageN", { page: n }),
                  }}
                />
              </div>
            )}
          </div>
        )}
      </WorkspaceFocus>
    </div>
  );
}
