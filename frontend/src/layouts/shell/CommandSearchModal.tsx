import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { matchPath, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, BookOpen, Compass, GitBranch, Search, Users, X } from "lucide-react";
import { cx, FOCUS_RING, SPRING_OVERLAY, SPRING_PILL } from "@/components/ds";
import { SHELL_ICONS } from "@/layouts/shell/icons";
import type { ShellIconName } from "@/layouts/shell/shellRoutes";
import { buildPath, PATHS, withQuery } from "@/routes/paths";
import { adminService } from "@/services/adminService";
import { caseService } from "@/services/caseService";
import { courseService } from "@/services/courseService";
import type { Role } from "@/types";

export interface CommandItem {
  id: string;
  group: "filter" | "nav" | "courses" | "cases" | "users";
  title: string;
  subtitle?: string;
  badge?: string;
  to: string;
  shellIcon?: ShellIconName;
}

interface DynamicRecords {
  courses: CommandItem[];
  cases: CommandItem[];
  users: CommandItem[];
}

export interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
  role: Role;
  userId?: string;
  placeholder: string;
  initialQuery?: string;
}

const INLINE_QUERY_PATTERNS: readonly string[] = [
  PATHS.ADMIN.COURSES,
  PATHS.ADMIN.CASES,
  PATHS.ADMIN.USERS,
  PATHS.LECTURER.COURSES,
  PATHS.LECTURER.COURSE_DETAIL,
  PATHS.LECTURER.CASES,
  PATHS.LECTURER.COURSE_CASES,
  PATHS.STUDENT.ROOT,
  PATHS.STUDENT.DESK,
  PATHS.STUDENT.COURSES,
];

export function supportsInlineQueryFilter(pathname: string): boolean {
  return INLINE_QUERY_PATTERNS.some((pattern) => Boolean(matchPath({ path: pattern, end: true }, pathname)));
}

export function buildRoleNavCommands(
  role: Role,
  t: (key: string) => string,
): CommandItem[] {
  if (role === "ADMIN") {
    const A = PATHS.ADMIN;
    return [
      { id: "nav-admin-dashboard", group: "nav", title: t("shell.titles.adminDashboard"), to: A.DASHBOARD, shellIcon: "layout-dashboard" },
      { id: "nav-admin-users", group: "nav", title: t("shell.titles.adminUsers"), to: A.USERS, shellIcon: "users" },
      { id: "nav-admin-courses", group: "nav", title: t("shell.titles.adminCourses"), to: A.COURSES, shellIcon: "book-open" },
      { id: "nav-admin-cases", group: "nav", title: t("shell.titles.adminCases"), to: A.CASES, shellIcon: "git-branch" },
      { id: "nav-admin-rubric", group: "nav", title: t("shell.titles.adminRubric"), to: A.RUBRIC, shellIcon: "flask-conical" },
      { id: "nav-admin-logs", group: "nav", title: t("shell.titles.adminLogs"), to: A.LOGS, shellIcon: "file-text" },
      { id: "nav-admin-ai", group: "nav", title: t("shell.titles.adminAiService"), to: A.AI_SERVICE, shellIcon: "cpu" },
      { id: "nav-admin-settings", group: "nav", title: t("shell.titles.adminSettings"), to: A.SETTINGS, shellIcon: "sliders-horizontal" },
      { id: "nav-admin-profile", group: "nav", title: t("shell.titles.profile"), to: A.PROFILE, shellIcon: "user-check" },
    ];
  }

  if (role === "LECTURER") {
    const L = PATHS.LECTURER;
    return [
      { id: "nav-lec-dashboard", group: "nav", title: t("shell.titles.lecturerDashboard"), to: L.DASHBOARD, shellIcon: "layout-dashboard" },
      { id: "nav-lec-courses", group: "nav", title: t("shell.titles.courses"), to: L.COURSES, shellIcon: "book-open" },
      { id: "nav-lec-studio", group: "nav", title: t("shell.titles.aiStudio"), to: L.AI_STUDIO, shellIcon: "cpu" },
      { id: "nav-lec-cases", group: "nav", title: t("shell.titles.cases"), to: L.CASES, shellIcon: "git-branch" },
      { id: "nav-lec-feedback", group: "nav", title: t("shell.titles.feedbackQueue"), to: L.FEEDBACK, shellIcon: "message-square" },
      { id: "nav-lec-stats", group: "nav", title: t("shell.titles.statistics"), to: L.STATISTICS, shellIcon: "chart-column" },
      { id: "nav-lec-rubric", group: "nav", title: t("shell.titles.rubric"), to: L.RUBRIC, shellIcon: "flask-conical" },
      { id: "nav-lec-profile", group: "nav", title: t("shell.titles.profile"), to: L.PROFILE, shellIcon: "user-check" },
    ];
  }

  const S = PATHS.STUDENT;
  return [
    { id: "nav-stu-desk", group: "nav", title: t("shell.titles.desk"), to: S.ROOT, shellIcon: "layout-dashboard" },
    { id: "nav-stu-courses", group: "nav", title: t("shell.titles.myCourses"), to: S.COURSES, shellIcon: "book-open" },
    { id: "nav-stu-join", group: "nav", title: t("shell.titles.joinClass"), to: withQuery(S.COURSES, { join: true }), shellIcon: "key-round" },
    { id: "nav-stu-profile", group: "nav", title: t("shell.titles.profile"), to: S.PROFILE, shellIcon: "user-check" },
  ];
}

const FOCUSABLE_IN_DIALOG =
  'input:not([disabled]),button:not([disabled]):not([tabindex="-1"]),[tabindex]:not([tabindex="-1"])';

export function CommandSearchModal({
  open,
  onClose,
  role,
  userId,
  placeholder,
  initialQuery = "",
}: CommandSearchModalProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const reduced = useReducedMotion() ?? false;
  const dialogId = useId();
  const listboxId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const didNavigateRef = useRef(false);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [query, setQuery] = useState(initialQuery);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [records, setRecords] = useState<DynamicRecords>({ courses: [], cases: [], users: [] });

  useEffect(() => {
    if (!open) return;
    didNavigateRef.current = false;
    openerRef.current = document.activeElement as HTMLElement | null;
    setQuery(initialQuery);
    setActiveIndex(0);
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = prevOverflow;
      if (!didNavigateRef.current) {
        openerRef.current?.focus?.();
      }
    };
  }, [open, initialQuery]);

  const adminSearch = role === "ADMIN" ? query.trim() : "";
  const cacheKey = JSON.stringify([userId, role, adminSearch, t("shell.searchLabel")]);
  const recordsCurrent = loadedKey === cacheKey;

  useEffect(() => {
    if (!open || recordsCurrent) return;

    let cancelled = false;
    setLoadingRecords(true);

    const load = async () => {
      try {
        if (role === "ADMIN") {
          const [courseRes, caseRes, userRes] = await Promise.all([
            adminService.getCourses({ size: 8, search: adminSearch || undefined }),
            adminService.getCases({ size: 8, search: adminSearch || undefined }),
            adminService.getUsers({ size: 8, search: adminSearch || undefined }),
          ]);
          if (cancelled) return;
          setRecords({
            courses: courseRes.courses.map((c) => ({
              id: `course-${c.id}`,
              group: "courses",
              title: c.name,
              subtitle: c.lecturerName,
              badge: c.courseCode ?? undefined,
              to: withQuery(PATHS.ADMIN.COURSES, { q: c.courseCode ?? c.name }),
            })),
            cases: caseRes.cases.map((cs) => ({
              id: `case-${cs.id}`,
              group: "cases",
              title: cs.title,
              subtitle: cs.courseName,
              badge: cs.courseCode,
              to: withQuery(PATHS.ADMIN.CASES, { q: cs.title }),
            })),
            users: userRes.users.map((u) => ({
              id: `user-${u.id}`,
              group: "users",
              title: u.name,
              subtitle: u.email,
              badge: t(`g6.users.role.${u.role.toLowerCase()}`),
              to: withQuery(PATHS.ADMIN.USERS, { q: u.email || u.name }),
            })),
          });
          setLoadedKey(cacheKey);
          return;
        }

        if (role === "LECTURER") {
          const myCourses = await courseService.getMyCourses({ includeArchived: false });
          const [myCases, rosterResults] = await Promise.all([
            myCourses.length > 0
              ? caseService.getCasesByCourses(myCourses.slice(0, 8).map((c) => c.id))
              : Promise.resolve([]),
            Promise.allSettled(
              myCourses.slice(0, 6).map(async (c) => ({
                course: c,
                students: await courseService.getCourseStudents(c.id),
              })),
            ),
          ]);
          if (cancelled) return;
          const courseMap = new Map(myCourses.map((c) => [c.id, c]));
          const seenGroups = new Set<string>();
          const dedupedCases = myCases.filter((cs) => {
            const groupKey = cs.caseGroupId ?? cs.id;
            if (seenGroups.has(groupKey)) return false;
            seenGroups.add(groupKey);
            return true;
          });

          const seenStudents = new Set<string>();
          const studentItems: CommandItem[] = [];
          for (const res of rosterResults) {
            if (res.status !== "fulfilled") continue;
            const { course, students } = res.value;
            for (const st of students) {
              const key = st.studentId || st.email;
              if (!key || seenStudents.has(key)) continue;
              seenStudents.add(key);
              studentItems.push({
                id: `student-${key}`,
                group: "users",
                title: st.fullName,
                subtitle: st.email,
                badge: course.courseCode ?? course.name,
                to: buildPath(PATHS.LECTURER.COURSE_DETAIL, { courseId: course.id }),
              });
            }
          }

          setRecords({
            courses: myCourses.map((c) => ({
              id: `course-${c.id}`,
              group: "courses",
              title: c.name,
              badge: c.courseCode ?? undefined,
              to: buildPath(PATHS.LECTURER.COURSE_DETAIL, { courseId: c.id }),
            })),
            cases: dedupedCases.slice(0, 16).map((cs) => {
              const parentCourse = courseMap.get(cs.courseId);
              return {
                id: `case-${cs.id}`,
                group: "cases",
                title: cs.title,
                subtitle: parentCourse?.name,
                badge: parentCourse?.courseCode ?? undefined,
                to: buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: cs.id }),
              };
            }),
            users: studentItems,
          });
          setLoadedKey(cacheKey);
          return;
        }

        const dash = await courseService.getStudentDashboard();
        if (cancelled) return;
        setRecords({
          courses: dash.enrolledCourses.map((c) => ({
            id: `course-${c.id}`,
            group: "courses",
            title: c.name,
            badge: c.courseCode ?? undefined,
            to: buildPath(PATHS.STUDENT.COURSE_DETAIL, { courseId: c.id }),
          })),
          cases: dash.recentCases.slice(0, 16).map((cs) => {
            const isReview = (cs.learningMode ?? cs.learning_mode) === "REVIEW_STUDY";
            return {
              id: `case-${cs.id}`,
              group: "cases",
              title: cs.title,
              subtitle: cs.course_name,
              badge: cs.courseCode ?? undefined,
              to: buildPath(
                isReview ? PATHS.STUDENT.REVIEW_STUDY : PATHS.STUDENT.BRANCHING_PLAY,
                { caseId: cs.id },
              ),
            };
          }),
          users: [],
        });
        setLoadedKey(cacheKey);
      } catch {
        // Non-blocking: navigation destinations remain available even if record prefetch fails
      } finally {
        if (!cancelled) setLoadingRecords(false);
      }
    };

    const timer = window.setTimeout(() => void load(), adminSearch ? 250 : 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, role, cacheKey, recordsCurrent, adminSearch, t]);

  const navCommands = useMemo(() => buildRoleNavCommands(role, t), [role, t]);
  const canFilterCurrentPage = supportsInlineQueryFilter(location.pathname);

  const filteredItems = useMemo(() => {
    const trimmed = query.trim();
    const needle = trimmed.toLowerCase();
    const matches = (item: CommandItem) => {
      if (!needle) return true;
      return (
        item.title.toLowerCase().includes(needle) ||
        (item.subtitle?.toLowerCase().includes(needle) ?? false) ||
        (item.badge?.toLowerCase().includes(needle) ?? false)
      );
    };

    const navMatches = navCommands.filter(matches);
    const matchesRecord = role === "ADMIN" ? () => true : matches;
    const userMatches = recordsCurrent ? records.users.filter(matchesRecord).slice(0, needle ? 8 : 3) : [];
    const courseMatches = recordsCurrent ? records.courses.filter(matchesRecord).slice(0, needle ? 8 : 5) : [];
    const caseMatches = recordsCurrent ? records.cases.filter(matchesRecord).slice(0, needle ? 8 : 5) : [];

    const filterCurrent: CommandItem[] =
      trimmed && canFilterCurrentPage
        ? [
            {
              id: "filter-current-page",
              group: "filter",
              title: `${t("shell.searchLabel")}: “${trimmed}”`,
              to: (() => {
                const params = new URLSearchParams(location.search);
                params.set("q", trimmed);
                return `${location.pathname}?${params.toString()}`;
              })(),
            },
          ]
        : [];

    return [...navMatches, ...userMatches, ...courseMatches, ...caseMatches, ...filterCurrent];
  }, [query, navCommands, records, recordsCurrent, role, canFilterCurrentPage, location.pathname, location.search, t]);

  const safeActiveIndex =
    filteredItems.length === 0 ? -1 : Math.min(activeIndex, filteredItems.length - 1);

  useEffect(() => {
    if (safeActiveIndex >= 0) {
      itemRefs.current[safeActiveIndex]?.scrollIntoView({ block: "nearest" });
    }
  }, [safeActiveIndex]);

  function executeCommand(item: CommandItem) {
    didNavigateRef.current = true;
    onClose();
    navigate(item.to);
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }

    if (event.key === "Tab") {
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_IN_DIALOG));
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
        return;
      }
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
        return;
      }
      return;
    }

    if (filteredItems.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (event.key === "Enter" && safeActiveIndex >= 0) {
      event.preventDefault();
      executeCommand(filteredItems[safeActiveIndex]);
    }
  }

  if (typeof document === "undefined") return null;

  const groupedSections: Array<{ key: CommandItem["group"]; heading: string; items: Array<{ item: CommandItem; flatIndex: number }> }> = [];
  const groupHeadings: Record<CommandItem["group"], string> = {
    nav: t("shell.mainNav"),
    users: role === "ADMIN" ? t("nav.admin.users") : t("g6.users.kpi.students"),
    courses: t("nav.lecturer.courses"),
    cases: t("nav.lecturer.cases"),
    filter: t("shell.searchLabel"),
  };

  filteredItems.forEach((item, flatIndex) => {
    let section = groupedSections.find((s) => s.key === item.group);
    if (!section) {
      section = { key: item.group, heading: groupHeadings[item.group], items: [] };
      groupedSections.push(section);
    }
    section.items.push({ item, flatIndex });
  });

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          onKeyDown={handleKeyDown}
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto px-4 pt-[11vh] pb-8"
        >
          <motion.div
            aria-hidden="true"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={t("shell.searchLabel")}
            id={dialogId}
            tabIndex={-1}
            initial={reduced ? false : { opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, scale: 0.98, y: -4 }}
            transition={SPRING_OVERLAY}
            className="relative z-10 flex w-full max-w-[580px] flex-col overflow-hidden rounded-eb-xl bg-surface shadow-eb-dialog ring-1 ring-line outline-none"
          >
            <div className="flex items-center gap-3 border-b border-line-soft px-4 py-3.5">
              <Search size={18} strokeWidth={2} className="shrink-0 text-primary" aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                role="combobox"
                aria-expanded="true"
                aria-controls={listboxId}
                aria-activedescendant={
                  safeActiveIndex >= 0 ? `${dialogId}-opt-${filteredItems[safeActiveIndex].id}` : undefined
                }
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                maxLength={100}
                placeholder={placeholder}
                className="min-w-0 flex-1 bg-transparent text-[15px] leading-6 text-ink placeholder:text-ink-secondary focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setActiveIndex(0);
                    inputRef.current?.focus();
                  }}
                  aria-label={t("states.noResults.clear")}
                  className={cx(
                    "flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-eb-sm text-ink-secondary hover:bg-canvas hover:text-ink",
                    FOCUS_RING,
                  )}
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className={cx(
                  "flex h-6 shrink-0 cursor-pointer items-center rounded-eb-sm border border-line bg-canvas px-2 text-[11px] leading-4 font-medium text-ink-secondary hover:bg-surface-hover hover:text-ink",
                  FOCUS_RING,
                )}
              >
                Esc
              </button>
            </div>

            <div
              id={listboxId}
              role="listbox"
              aria-label={t("shell.searchLabel")}
              className="flex max-h-[380px] flex-col gap-3 overflow-y-auto p-2.5 [scrollbar-width:thin]"
            >
              {filteredItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-1.5 py-10 text-center">
                  <Compass size={22} strokeWidth={1.75} className="text-ink-muted" aria-hidden="true" />
                  <p className="text-[14px] leading-5 font-medium text-ink">
                    {loadingRecords ? t("states.loading.label") : t("states.noResults.title")}
                  </p>
                </div>
              ) : (
                groupedSections.map((section) => (
                  <div key={section.key} className="flex flex-col gap-0.5">
                    <p className="px-2.5 py-1 text-[11px] leading-4 font-semibold tracking-[0.04em] text-ink-secondary uppercase">
                      {section.heading}
                    </p>
                    {section.items.map(({ item, flatIndex }) => {
                      const active = flatIndex === safeActiveIndex;
                      const NavIcon = item.shellIcon ? SHELL_ICONS[item.shellIcon] : null;
                      return (
                        <button
                          key={item.id}
                          id={`${dialogId}-opt-${item.id}`}
                          ref={(el) => {
                            itemRefs.current[flatIndex] = el;
                          }}
                          type="button"
                          role="option"
                          tabIndex={-1}
                          aria-selected={active}
                          onMouseEnter={() => setActiveIndex(flatIndex)}
                          onClick={() => executeCommand(item)}
                          className={cx(
                            "relative flex w-full cursor-pointer items-center gap-3 rounded-eb-md px-3 py-2.5 text-left transition-colors",
                            active ? "text-ink" : "text-ink-secondary hover:text-ink",
                            FOCUS_RING,
                          )}
                        >
                          {active && (
                            <motion.span
                              aria-hidden="true"
                              layoutId={reduced ? undefined : `cmd-active-${dialogId}`}
                              transition={SPRING_PILL}
                              className="pointer-events-none absolute inset-0 rounded-eb-md bg-selected/85 shadow-[inset_0_0_0_1px_rgb(42_78_127/0.18)]"
                            />
                          )}
                          <span className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-eb-sm bg-canvas text-primary">
                            {NavIcon ? (
                              <NavIcon size={16} strokeWidth={2} aria-hidden="true" />
                            ) : item.group === "users" ? (
                              <Users size={16} strokeWidth={1.9} aria-hidden="true" />
                            ) : item.group === "courses" ? (
                              <BookOpen size={16} strokeWidth={1.9} aria-hidden="true" />
                            ) : item.group === "cases" ? (
                              <GitBranch size={16} strokeWidth={1.9} aria-hidden="true" />
                            ) : (
                              <Search size={16} strokeWidth={1.9} aria-hidden="true" />
                            )}
                          </span>
                          <span className="relative z-10 flex min-w-0 flex-1 flex-col">
                            <span className="truncate text-[13.5px] leading-5 font-medium text-ink">
                              {item.title}
                            </span>
                            {item.subtitle && (
                              <span className="truncate text-[12px] leading-4 text-ink-secondary">
                                {item.subtitle}
                              </span>
                            )}
                          </span>
                          {item.badge && (
                            <span className="relative z-10 shrink-0 rounded-full bg-surface px-2.5 py-0.5 text-[11px] leading-4 font-semibold whitespace-nowrap text-primary shadow-[inset_0_0_0_1px_var(--color-line)]">
                              {item.badge}
                            </span>
                          )}
                          <ArrowRight
                            size={14}
                            aria-hidden="true"
                            className={cx(
                              "relative z-10 shrink-0 transition-transform duration-150",
                              active ? "translate-x-0.5 text-primary opacity-100" : "opacity-0",
                            )}
                          />
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
