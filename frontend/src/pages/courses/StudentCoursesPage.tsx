/**
 * Student · "Khóa học của tôi" — Figma 07.3, with the "Tham gia lớp học" dialog 07.4 (?join=true).
 *
 * Real data: GET /student/courses returns enrolled courses for the authenticated student.
 * Joining: POST /courses/enroll with { inviteCode }.
 */
import { matchesOffering, offeringLabel } from "@/pages/courses/courseLabel";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import {
  BookOpen,
  Calendar,
  ChevronRight,
  CircleCheck,
  GitBranch,
  KeyRound,
  School,
  UserCheck,
  X,
} from "lucide-react";
import {
  Button,
  Dialog,
  Field,
  MetricCard,
  SearchField,
  SectionHeading,
  StatusPill,
  Toast,
  ToastRegion,
  cx,
  FOCUS_RING,
} from "@/components/ds";
import { EmptyState, ErrorState, NoResultsState } from "@/components/feedback";
import { PATHS, buildPath, withQuery } from "@/routes/paths";
import { Card } from "@/pages/branching/components/parts";
import { courseService } from "@/services/courseService";
import type { EnrolledCourse } from "@/services/mappers/course";

export function StudentCoursesPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const joinOpen = params.get("join") === "true";

  const [courses, setCourses] = useState<EnrolledCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState(() => params.get("q") ?? "");

  useEffect(() => {
    setQuery(params.get("q") ?? "");
  }, [params]);

  const [code, setCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const loadCourses = async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await courseService.getStudentCourses();
      setCourses(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCourses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter((c) => {
      const hay = `${c.name} ${c.courseCode ?? ""} ${c.lecturerName ?? ""}`.toLowerCase();
      return hay.includes(q) || matchesOffering(c, q, t);
    });
  }, [courses, query, t]);

  const totalPublishedCases = useMemo(
    () => courses.reduce((sum, c) => sum + (c.publishedCasesCount ?? 0), 0),
    [courses],
  );

  const totalCompletedCases = useMemo(
    () => courses.reduce((sum, c) => sum + (c.completedCasesCount ?? 0), 0),
    [courses],
  );

  const openJoin = () => {
    setJoinError(null);
    setCode("");
    navigate(withQuery(PATHS.STUDENT.COURSES, { join: true }));
  };

  const closeJoin = () => {
    setJoinError(null);
    setCode("");
    navigate(PATHS.STUDENT.COURSES);
  };

  const handleJoinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      setJoinError(t("g5.courses.error.invalidCode"));
      return;
    }

    setJoining(true);
    setJoinError(null);
    try {
      const enrolled = await courseService.enrollCourse(trimmed);
      setCourses((prev) => [enrolled, ...prev.filter((c) => c.id !== enrolled.id)]);
      setJoinError(null);
      setCode("");
      setToastMessage(t("g5.courses.joinSuccess"));
      navigate(buildPath(PATHS.STUDENT.COURSE_DETAIL, { courseId: enrolled.id }));
    } catch (err: unknown) {
      if (isAxiosError(err)) {
        const status = err.response?.status;
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        if (status === 400) {
          setJoinError(t("g5.courses.error.invalidCode"));
        } else if (status === 404) {
          setJoinError(t("g5.courses.error.notFound"));
        } else if (status === 409) {
          if (msg === "Course is archived") {
            setJoinError(t("g5.courses.error.archived"));
          } else {
            setJoinError(t("g5.courses.error.alreadyEnrolled"));
          }
        } else if (status === 410) {
          setJoinError(t("g5.courses.error.disabled"));
        } else {
          setJoinError(t("g5.courses.error.generic"));
        }
      } else {
        setJoinError(t("g5.courses.error.generic"));
      }
    } finally {
      setJoining(false);
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "";
    try {
      return new Date(dateStr).toLocaleDateString(i18n.language === "vi" ? "vi-VN" : "en-US");
    } catch {
      return dateStr;
    }
  };

  const metricsReady = !loading && !error;

  return (
    <div className="flex flex-col gap-5">
      <ToastRegion>
        {toastMessage && (
          <Toast
            type="success"
            title={toastMessage}
            closeLabel={t("g5.common.close")}
            onClose={() => setToastMessage(null)}
          />
        )}
      </ToastRegion>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          variant="inline"
          icon={School}
          label={t("g5.desk.stats.enrolledCourses")}
          value={metricsReady ? courses.length : "—"}
        />
        <MetricCard
          variant="inline"
          icon={GitBranch}
          label={t("g5.desk.stats.publishedCases")}
          value={metricsReady ? totalPublishedCases : "—"}
        />
        <MetricCard
          variant="inline"
          icon={CircleCheck}
          label={t("g5.common.completed")}
          value={metricsReady ? totalCompletedCases : "—"}
        />
      </div>

      <Card className="gap-5">
        <SectionHeading
          title={t("g5.courses.listTitle")}
          count={metricsReady ? courses.length : undefined}
          actions={
            <div className="flex flex-wrap items-center gap-3">
              {courses.length > 0 && (
                <SearchField
                  label={t("shell.search.student")}
                  placeholder={t("shell.search.student")}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              )}
              <Button
                variant="primary"
                size="sm"
                leadingIcon={KeyRound}
                iconStrokeWidth={1.36}
                onClick={openJoin}
              >
                {t("g5.courses.join")}
              </Button>
            </div>
          }
        />

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-44 animate-pulse rounded-eb-lg bg-surface-muted" />
            ))}
          </div>
        ) : error ? (
          <ErrorState
            framed={false}
            title={t("states.error.courses.title")}
            description={t("states.error.courses.description")}
            onRetry={loadCourses}
            className="w-full min-w-0"
          />
        ) : courses.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            framed={false}
            title={t("g5.courses.emptyTitle")}
            description={t("g5.courses.emptyBody")}
            action={{ label: t("g5.courses.join"), onClick: openJoin }}
            className="self-center"
          />
        ) : filteredCourses.length === 0 ? (
          <NoResultsState
            framed={false}
            keyword={query.trim()}
            onClear={() => setQuery("")}
            className="self-center"
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredCourses.map((course) => {
              const publishedCount = course.publishedCasesCount ?? 0;
              const completedCount = course.completedCasesCount ?? 0;
              const hasCaseMetrics = typeof course.publishedCasesCount === "number";
              const detailPath = buildPath(PATHS.STUDENT.COURSE_DETAIL, { courseId: course.id });
              return (
                <div
                  key={course.id}
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest("a,button")) return;
                    navigate(detailPath);
                  }}
                  className="flex cursor-pointer flex-col justify-between rounded-eb-lg bg-canvas p-5 transition-colors hover:bg-surface-hover"
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-eb-md bg-selected text-link">
                        <School size={20} aria-hidden="true" />
                      </span>
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {course.courseCode && course.courseCode.trim().toUpperCase() !== course.name.trim().toUpperCase() && (
                          <StatusPill tone="info" size="xs">
                            {course.courseCode}
                          </StatusPill>
                        )}
                        {hasCaseMetrics && (
                          <StatusPill
                            tone={publishedCount > 0 && completedCount >= publishedCount ? "success" : "neutral"}
                            size="xs"
                            icon={publishedCount > 0 && completedCount >= publishedCount ? CircleCheck : GitBranch}
                          >
                            {`${completedCount}/${publishedCount}`}
                          </StatusPill>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <h3 className="line-clamp-2 text-[15px] leading-5 font-medium text-ink" title={course.name}>
                        <Link to={detailPath} aria-label={[course.name, offeringLabel(course)].filter(Boolean).join(" · ")} className={cx("rounded-sm hover:text-link", FOCUS_RING)}>
                          {course.name}
                        </Link>
                      </h3>
                      {offeringLabel(course) && <p className="break-words text-sm text-ink-secondary">{offeringLabel(course)}</p>}
                      {course.lecturerName && (
                        <p className="flex items-center gap-1.5 truncate text-[12px] leading-4 text-ink-secondary">
                          <UserCheck size={13} className="shrink-0 text-link" aria-hidden="true" />
                          <span className="truncate">
                            {t("g2.courses.details.infoLecturer", { name: course.lecturerName })}
                          </span>
                        </p>
                      )}
                      {course.description && (
                        <p className="line-clamp-2 max-w-[72ch] text-[13px] leading-5 text-ink-secondary">
                          {course.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-line-soft pt-3">
                    {course.enrolledAt ? (
                      <span className="flex min-w-0 items-center gap-1.5 truncate text-[12px] leading-4 tabular-nums text-ink-secondary">
                        <Calendar size={13} className="shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {t("g5.courses.enrolledAt", { date: formatDate(course.enrolledAt) })}
                        </span>
                      </span>
                    ) : (
                      <span />
                    )}
                    <Button
                      size="sm"
                      variant="secondary"
                      trailingIcon={ChevronRight}
                      aria-label={[t("g5.courses.viewCases"), course.name, offeringLabel(course)].filter(Boolean).join(" · ")}
                      to={detailPath}
                    >
                      {t("g5.courses.viewCases")}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Dialog
        open={joinOpen}
        onClose={closeJoin}
        title={t("g5.courses.joinTitle")}
        description={t("g5.courses.joinDescription")}
        actions={
          <>
            <Button variant="secondary" size="md" onClick={closeJoin} disabled={joining}>
              {t("g5.common.cancel")}
            </Button>
            <Button size="md" onClick={handleJoinSubmit} disabled={joining || !code.trim()}>
              {t("g5.courses.joinSubmit")}
            </Button>
          </>
        }
      >
        <button
          type="button"
          onClick={closeJoin}
          aria-label={t("g5.common.close")}
          className={cx(
            "absolute top-6 right-6 flex size-5 cursor-pointer items-center justify-center rounded-eb-sm text-ink-secondary",
            FOCUS_RING,
          )}
        >
          <X aria-hidden="true" size={20} absoluteStrokeWidth strokeWidth={1.33} />
        </button>

        <form onSubmit={handleJoinSubmit} className="flex flex-col gap-3 pt-2">
          {joinError && (
            <div
              role="alert"
              className="rounded-eb-sm border border-error-border bg-error-bg p-3 text-[13px] leading-5 text-error-text"
            >
              {joinError}
            </div>
          )}
          <Field
            label={t("g5.courses.codeLabel")}
            leadingIcon={KeyRound}
            iconStrokeWidth={1.36}
            placeholder={t("g5.courses.codePlaceholder")}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            maxLength={32}
            autoFocus
            required
          />
        </form>
      </Dialog>
    </div>
  );
}
