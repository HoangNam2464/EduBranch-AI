/**
 * EduBranch AI — Application route tree.
 *
 * Paths come from routes/paths.ts only. Each role area is wrapped by the
 * shared PrivateRoute guard and its own layout.
 */

import { useEffect, useSyncExternalStore } from "react";
import { createBrowserRouter, RouterProvider, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PATHS } from "@/routes/paths";
import { PrivateRoute } from "@/routes/PrivateRoute";
import { resolveTitleKey } from "@/layouts/shell/shellRoutes";

import { PublicLayout } from "@/layouts/PublicLayout";
import { LecturerLayout } from "@/layouts/LecturerLayout";
import { StudentLayout } from "@/layouts/StudentLayout";
import { AdminLayout } from "@/layouts/AdminLayout";

import { NotFoundPage } from "@/pages/errors/NotFoundPage";
import { ForbiddenPage } from "@/pages/errors/ForbiddenPage";
import { RouteErrorPage } from "@/pages/errors/RouteErrorPage";
import { ServerErrorPage } from "@/pages/errors/ServerErrorPage";

import { LandingPage } from "@/pages/landing/LandingPage";
import { LoginPage } from "@/pages/auth/LoginPage";
import { RegisterPage } from "@/pages/auth/RegisterPage";
import { ForgotPasswordPage } from "@/pages/auth/ForgotPasswordPage";
import { ResetPasswordPage } from "@/pages/auth/ResetPasswordPage";
import { OAuthCallbackPage } from "@/pages/auth/OAuthCallbackPage";
import { LecturerPendingVerificationPage } from "@/pages/auth/LecturerPendingVerificationPage";
import { AdminLoginPage } from "@/pages/auth/AdminLoginPage";
import { ProfileEditPage } from "@/pages/profile/ProfileEditPage";

import { LecturerDashboardPage } from "@/pages/dashboard/LecturerDashboardPage";
import { StudentDeskPage } from "@/pages/dashboard/StudentDeskPage";
import { AdminDashboardPage } from "@/pages/dashboard/AdminDashboardPage";

import { CoursesPage } from "@/pages/courses/CoursesPage";
import { CourseWorkspacePage } from "@/pages/courses/CourseWorkspacePage";
import { StudentCoursesPage } from "@/pages/courses/StudentCoursesPage";
import { StudentCourseDetailPage } from "@/pages/courses/StudentCourseDetailPage";
import { MaterialsPage } from "@/pages/materials/MaterialsPage";
import { RagSourceInspectorPage } from "@/pages/materials/RagSourceInspectorPage";
import { CasesPage } from "@/pages/cases/CasesPage";
import { CaseReviewPage } from "@/pages/cases/CaseReviewPage";
import { AiStudioPage } from "@/pages/cases/AiStudioPage";
import { CaseRubricPage } from "@/pages/rubric/CaseRubricPage";
import { LecturerFeedbackPage } from "@/pages/feedback/LecturerFeedbackPage";
import { StudentSubmissionFeedbackPage } from "@/pages/feedback/StudentSubmissionFeedbackPage";
import { ReviewFeedbackPage } from "@/pages/feedback/ReviewFeedbackPage";
import { StatisticsPage } from "@/pages/statistics/StatisticsPage";

import { BranchingCasePlayerPage } from "@/pages/branching/BranchingCasePlayerPage";
import { BranchingReviewPage } from "@/pages/branching/BranchingReviewPage";
import { ReflectionPage } from "@/pages/branching/ReflectionPage";
import { StudentAttemptsHistoryPage } from "@/pages/branching/StudentAttemptsHistoryPage";
import { ReviewStudyPage } from "@/pages/review-study/ReviewStudyPage";
import { ChallengeSupportPage } from "@/pages/challenge/ChallengeSupportPage";

import { AdminUsersPage } from "@/pages/admin/AdminUsersPage";
import { AdminCoursesPage } from "@/pages/admin/AdminCoursesPage";
import { AdminCasesPage } from "@/pages/admin/AdminCasesPage";
import { AdminLogsPage } from "@/pages/admin/AdminLogsPage";
import { AdminAiConfigPage } from "@/pages/admin/AdminAiConfigPage";
import { AdminSettingsPage } from "@/pages/admin/AdminSettingsPage";
import { AdminRubricPage } from "@/pages/admin/AdminRubricPage";

const { LECTURER: L, STUDENT: S, ADMIN: A, AUTH } = PATHS;

// Reset pending requests and dialog state when switching courses.
function CourseSection({ page: Page }: { page: typeof MaterialsPage | typeof CasesPage }) {
  const { courseId } = useParams();
  return <Page key={courseId} />;
}

const router = createBrowserRouter([
  {
    path: PATHS.HOME,
    element: <LandingPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    element: <PublicLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { path: AUTH.LOGIN, element: <LoginPage /> },
      { path: AUTH.REGISTER, element: <RegisterPage /> },
      { path: AUTH.FORGOT_PASSWORD, element: <ForgotPasswordPage /> },
      { path: AUTH.RESET_PASSWORD, element: <ResetPasswordPage /> },
      { path: AUTH.OAUTH_CALLBACK, element: <OAuthCallbackPage /> },
    ],
  },
  {
    path: L.PENDING_VERIFICATION,
    element: (
      <PrivateRoute role="LECTURER" allowUnverifiedLecturer>
        <LecturerPendingVerificationPage />
      </PrivateRoute>
    ),
    errorElement: <RouteErrorPage />,
  },
  {
    path: AUTH.ADMIN_LOGIN,
    element: <AdminLoginPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: L.ROOT,
    element: (
      <PrivateRoute role="LECTURER">
        <LecturerLayout />
      </PrivateRoute>
    ),
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <LecturerDashboardPage /> },
      { path: L.DASHBOARD, element: <LecturerDashboardPage /> },
      { path: L.COURSES, element: <CoursesPage /> },
      { path: L.COURSE_DETAIL, element: <CourseWorkspacePage /> },
      { path: L.CASES, element: <CasesPage /> },
      { path: L.AI_STUDIO, element: <AiStudioPage /> },
      { path: L.COURSE_MATERIALS, element: <CourseSection page={MaterialsPage} /> },
      { path: L.MATERIAL_SOURCES, element: <RagSourceInspectorPage /> },
      { path: L.COURSE_CASES, element: <CourseSection page={CasesPage} /> },
      { path: L.CASE_REVIEW, element: <CaseReviewPage /> },
      { path: L.CASE_RUBRIC, element: <CaseRubricPage /> },
      { path: L.CASE_FEEDBACK, element: <LecturerFeedbackPage /> },
      { path: L.RUBRIC, element: <CaseRubricPage /> },
      { path: L.FEEDBACK, element: <LecturerFeedbackPage /> },
      { path: L.FEEDBACK_DETAIL, element: <StudentSubmissionFeedbackPage /> },
      { path: L.STATISTICS, element: <StatisticsPage /> },
      { path: L.PROFILE, element: <ProfileEditPage /> },
      { path: L.SETTINGS, element: <ProfileEditPage /> },
    ],
  },
  {
    path: S.ROOT,
    element: (
      <PrivateRoute role="STUDENT">
        <StudentLayout />
      </PrivateRoute>
    ),
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <StudentDeskPage /> },
      { path: S.DESK, element: <StudentDeskPage /> },
      { path: S.COURSES, element: <StudentCoursesPage /> },
      { path: S.COURSE_DETAIL, element: <StudentCourseDetailPage /> },
      { path: S.BRANCHING_PLAY, element: <BranchingCasePlayerPage /> },
      { path: S.BRANCHING_REVIEW, element: <BranchingReviewPage /> },
      { path: S.REFLECTION, element: <ReflectionPage /> },
      { path: S.CASE_HISTORY, element: <StudentAttemptsHistoryPage /> },
      { path: S.HISTORY, element: <StudentAttemptsHistoryPage /> },
      { path: S.REVIEW_STUDY, element: <ReviewStudyPage /> },
      { path: S.REVIEW_FEEDBACK, element: <ReviewFeedbackPage /> },
      { path: S.CHALLENGE, element: <ChallengeSupportPage /> },
      { path: S.PROFILE, element: <ProfileEditPage /> },
      { path: S.SETTINGS, element: <ProfileEditPage /> },
    ],
  },
  {
    path: A.ROOT,
    element: (
      <PrivateRoute role="ADMIN">
        <AdminLayout />
      </PrivateRoute>
    ),
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <AdminDashboardPage /> },
      { path: A.DASHBOARD, element: <AdminDashboardPage /> },
      { path: A.USERS, element: <AdminUsersPage /> },
      { path: A.COURSES, element: <AdminCoursesPage /> },
      { path: A.CASES, element: <AdminCasesPage /> },
      { path: A.RUBRIC, element: <AdminRubricPage /> },
      { path: A.RESEARCH, element: <AdminRubricPage /> },
      { path: A.CASE_RUBRIC, element: <AdminRubricPage /> },
      { path: A.LOGS, element: <AdminLogsPage /> },
      { path: A.AI_SERVICE, element: <AdminAiConfigPage /> },
      { path: A.SETTINGS, element: <AdminSettingsPage /> },
      { path: A.PROFILE, element: <ProfileEditPage /> },
    ],
  },
  // Full-page status screens: no sidebar, header or footer (Figma 01.4 / 01.5 / 01.7).
  { path: L.FORBIDDEN, element: <ForbiddenPage />, errorElement: <RouteErrorPage /> },
  { path: S.FORBIDDEN, element: <ForbiddenPage />, errorElement: <RouteErrorPage /> },
  { path: A.FORBIDDEN, element: <ForbiddenPage />, errorElement: <RouteErrorPage /> },
  { path: PATHS.SERVER_ERROR, element: <ServerErrorPage />, errorElement: <RouteErrorPage /> },
  {
    path: "*",
    element: <NotFoundPage />,
  },
]);

function resolveDocumentTitle(
  location: { pathname: string; search: string },
  t: (key: string) => string,
): string {
  const brand = t("g1.brand");
  const { pathname } = location;

  if (pathname === PATHS.HOME) {
    return `${brand} · ${t("g1.landing.hero.category")}`;
  }

  const shellKey = resolveTitleKey(location);
  if (shellKey) {
    return `${t(shellKey)} · ${brand}`;
  }

  if (pathname === AUTH.ADMIN_LOGIN) {
    return `${t("g1.admin.title")} · ${brand}`;
  }
  if (pathname === AUTH.LOGIN) {
    return `${t("g1.login.title")} · ${brand}`;
  }
  if (pathname === AUTH.REGISTER) {
    return `${t("g1.register.title")} · ${brand}`;
  }
  if (pathname === AUTH.FORGOT_PASSWORD) {
    return `${t("authRecovery.forgot.title")} · ${brand}`;
  }
  if (pathname === AUTH.RESET_PASSWORD) {
    return `${t("authRecovery.reset.title")} · ${brand}`;
  }
  if (pathname === AUTH.OAUTH_CALLBACK) {
    return `${t("g1.oauth.verifying")} · ${brand}`;
  }
  if (pathname === L.PENDING_VERIFICATION) {
    return `${t("g1.pendingVerification.title")} · ${brand}`;
  }
  if (pathname === PATHS.SERVER_ERROR) {
    return `${t("states.serverError.title")} · ${brand}`;
  }
  if (pathname === L.FORBIDDEN || pathname === S.FORBIDDEN || pathname === A.FORBIDDEN) {
    return `${t("states.forbidden.title")} · ${brand}`;
  }

  return `${t("states.notFound.title")} · ${brand}`;
}

export function AppRoutes() {
  const { t, i18n } = useTranslation();
  const loc = useSyncExternalStore(router.subscribe, () => router.state.location);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = i18n.resolvedLanguage ?? "vi";
    document.title = resolveDocumentTitle(loc, t);
  }, [loc, i18n.resolvedLanguage, t]);

  return <RouterProvider router={router} />;
}
