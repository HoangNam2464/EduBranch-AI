import { useState, type FormEvent } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Info } from "lucide-react";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/stores/authStore";
import type { RegisterRequest } from "@/types";
import { LanguageSwitcher, SocialSignIn } from "@/components/ds";
import { resolveSafeReturnUrl } from "@/utils/navigation";
import { PATHS } from "@/routes/paths";
import { authErrorMessage } from "@/pages/auth/components/authErrors";
import { FormMessage } from "@/pages/auth/components/FormMessage";
import {
  AuthAccountSwitch,
  AuthFormHeading,
  AuthPasswordField,
  AuthSelectField,
  AuthSplitLayout,
  AuthSubmitButton,
  AuthTextField,
} from "@/pages/auth/components/AuthLayout";
import { RoleSelector, type RegisterRole } from "@/pages/auth/components/RoleSelector";
import showcaseStudent from "@/pages/auth/assets/showcase-register-student.webp";
import showcaseLecturer from "@/pages/auth/assets/showcase-register-lecturer.webp";

const OTHER_DEPARTMENT = "Đơn vị / Khoa khác...";

const FACULTY_OPTIONS = [
  { category: "engineering", key: "computerScience", value: "Khoa Công nghệ Thông tin & Khoa học Máy tính" },
  { category: "engineering", key: "softwareSecurity", value: "Khoa Kỹ thuật Phần mềm & An toàn Thông tin" },
  { category: "engineering", key: "electronics", value: "Khoa Điện - Điện tử & Viễn thông" },
  { category: "engineering", key: "mechanical", value: "Khoa Cơ khí, Ô tô & Tự động hóa" },
  { category: "engineering", key: "construction", value: "Khoa Xây dựng & Kỹ thuật Công trình" },
  { category: "engineering", key: "architecture", value: "Khoa Kiến trúc, Mỹ thuật & Thiết kế Số" },
  { category: "business", key: "management", value: "Khoa Quản trị Kinh doanh" },
  { category: "business", key: "economics", value: "Khoa Kinh tế & Thương mại Quốc tế" },
  { category: "business", key: "finance", value: "Khoa Tài chính - Ngân hàng" },
  { category: "business", key: "accounting", value: "Khoa Kế toán & Kiểm toán" },
  { category: "business", key: "marketing", value: "Khoa Marketing & Truyền thông số" },
  { category: "business", key: "logistics", value: "Khoa Logistics & Quản lý Chuỗi Cung ứng" },
  { category: "law", key: "law", value: "Khoa Luật (Kinh tế, Dân sự & Quốc tế)" },
  { category: "law", key: "publicPolicy", value: "Khoa Quản trị Công & Chính sách Công" },
  { category: "health", key: "medicine", value: "Khoa Y (Y Đa khoa, Răng Hàm Mặt)" },
  { category: "health", key: "pharmacy", value: "Khoa Dược" },
  { category: "health", key: "nursing", value: "Khoa Điều dưỡng & Kỹ thuật Y học" },
  { category: "health", key: "publicHealth", value: "Khoa Y tế Công cộng & Quản trị Bệnh viện" },
  { category: "humanities", key: "languages", value: "Khoa Ngoại ngữ & Ngôn ngữ học Ứng dụng" },
  { category: "humanities", key: "tourism", value: "Khoa Du lịch, Khách sạn & Nhà hàng" },
  { category: "humanities", key: "communications", value: "Khoa Báo chí, Truyền thông & Quan hệ Công chúng" },
  { category: "humanities", key: "socialScience", value: "Khoa Khoa học Xã hội & Nhân văn (Tâm lý, Xã hội)" },
  { category: "education", key: "basicScience", value: "Khoa Khoa học Cơ bản & Ứng dụng (Toán, Lý, Hóa, Sinh)" },
  { category: "education", key: "education", value: "Khoa Sư phạm & Khoa học Giáo dục" },
  { category: "education", key: "environment", value: "Khoa Môi trường & Quản trị Tài nguyên" },
  { category: "institutes", key: "international", value: "Viện Đào tạo Quốc tế" },
  { category: "institutes", key: "postgraduate", value: "Viện Đào tạo Sau Đại học" },
  { category: "institutes", key: "research", value: "Phòng / Ban / Trung tâm Nghiên cứu" },
  { category: "institutes", key: "other", value: OTHER_DEPARTMENT },
] as const;

export function RegisterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const login = useAuthStore((s) => s.login);

  // The role lives in the URL (?role=lecturer|student) so 00.4 / 00.5 are linkable.
  const role: RegisterRole = searchParams.get("role")?.toUpperCase() === "LECTURER" ? "LECTURER" : "STUDENT";

  const [form, setForm] = useState<RegisterRequest>({
    email: "",
    password: "",
    fullName: "",
    role: "STUDENT",
  });

  // Role-specific fields (collected in the UI; not part of RegisterRequest yet — see report)
  const [studentId, setStudentId] = useState("");
  const [department, setDepartment] = useState("");
  const [customDepartment, setCustomDepartment] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<{ id: string; key: string } | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleRoleChange = (newRole: RegisterRole) => {
    setSearchParams({ role: newRole.toLowerCase() });
    setError(null);
    setFieldError(null);
  };

  const stateFrom = (location.state as { from?: Location | string })?.from;
  const returnUrl = stateFrom
    ? typeof stateFrom === "string"
      ? stateFrom
      : `${stateFrom.pathname}${stateFrom.search || ""}${stateFrom.hash || ""}`
    : null;

  function errorFor(id: string) {
    return fieldError?.id === id ? t(fieldError.key) : undefined;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    const formElement = e.currentTarget;
    const showError = (id: string, key: string) => {
      setError(null);
      setFieldError({ id, key });
      formElement.querySelector<HTMLElement>("#" + id)?.focus();
    };

    if (!form.fullName.trim()) {
      showError("register-fullname", "g1.errors.fullNameRequired");
      return;
    }
    if (!form.email.trim()) {
      showError("register-email", "g1.errors.universityEmailRequired");
      return;
    }
    if (role === "STUDENT" && !studentId.trim()) {
      showError("register-student-id", "g1.errors.studentIdRequired");
      return;
    }
    const finalDepartment = department === OTHER_DEPARTMENT ? customDepartment.trim() : department.trim();
    if (role === "LECTURER" && !finalDepartment) {
      showError(department === OTHER_DEPARTMENT ? "register-custom-department" : "register-department", "g1.errors.departmentRequired");
      return;
    }
    if (form.password.length < 8) {
      showError("register-password", "g1.errors.passwordMin");
      return;
    }
    if (form.password !== confirmPassword) {
      showError("register-confirm-password", "g1.errors.passwordMismatch");
      return;
    }

    setFieldError(null);
    setLoading(true);
    setError(null);
    setInfoMsg(null);

    try {
      const result = await authService.register({
        ...form,
        role,
        email: form.email.trim(),
        fullName: form.fullName.trim(),
      });
      login(result.user, result.accessToken);
      const destination = resolveSafeReturnUrl(returnUrl, result.user.role);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(authErrorMessage(err, t, "register"));
    } finally {
      setLoading(false);
    }
  }

  const handleSso = () => {
    setInfoMsg(t("g1.info.ssoPending"));
  };

  const isStudent = role === "STUDENT";

  return (
    <AuthSplitLayout showcaseImage={isStudent ? showcaseStudent : showcaseLecturer}>
      <form onSubmit={handleSubmit} noValidate
        onChange={(event) => {
          if (fieldError && event.target instanceof HTMLElement && event.target.id === fieldError.id) setFieldError(null);
        }}
        className="relative flex w-full max-w-[460px] sm:max-w-[480px] flex-col gap-5">
        <LanguageSwitcher className="self-end sm:absolute sm:right-0 sm:top-0" />
        <AuthFormHeading
          title={t("g1.register.title")}
          subtitle={isStudent ? t("g1.register.subtitleStudent") : t("g1.register.subtitleLecturer")}
        />

        {error && <FormMessage tone="error">{error}</FormMessage>}
        {infoMsg && <FormMessage tone="info">{infoMsg}</FormMessage>}

        <RoleSelector value={role} onChange={handleRoleChange} />

        <div className="flex flex-col gap-4 sm:flex-row">
          <AuthTextField
            id="register-fullname"
            error={errorFor("register-fullname")}
            label={t("g1.form.fullName")}
            type="text"
            autoComplete="name"
            required
            value={form.fullName}
            onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
            placeholder={t("g1.register.fullNamePlaceholder")}
          />
          <AuthTextField
            id="register-email"
            error={errorFor("register-email")}
            label={t("g1.form.email")}
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            placeholder={t("g1.register.emailPlaceholder")}
          />
        </div>

        {isStudent ? (
          <AuthTextField
            id="register-student-id"
            error={errorFor("register-student-id")}
            label={t("g1.register.studentId")}
            type="text"
            required
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            placeholder={t("g1.register.studentIdPlaceholder")}
          />
        ) : (
          <div className="flex flex-col gap-3">
            <AuthSelectField
              id="register-department"
              error={errorFor("register-department")}
              label={t("g1.register.department")}
              required
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                if (fieldError?.id === "register-department" || fieldError?.id === "register-custom-department") setFieldError(null);
                if (e.target.value !== OTHER_DEPARTMENT) {
                  setCustomDepartment("");
                }
              }}
              placeholder={t("g1.register.departmentSelectPlaceholder")}
              options={FACULTY_OPTIONS.map(({ category, key, value }) => ({
                category: t("g1.register.facultyCategories." + category),
                label: t("g1.register.faculties." + key),
                value,
              }))}
            />
            {department === OTHER_DEPARTMENT && (
              <AuthTextField
                id="register-custom-department"
                error={errorFor("register-custom-department")}
                label={t("g1.register.customDepartmentLabel")}
                type="text"
                required
                value={customDepartment}
                onChange={(e) => setCustomDepartment(e.target.value)}
                placeholder={t("g1.register.customDepartmentPlaceholder")}
              />
            )}
          </div>
        )}

        <div className="flex flex-col gap-4 sm:flex-row">
          <AuthPasswordField
            id="register-password"
            error={errorFor("register-password")}
            label={t("g1.form.password")}
            autoComplete="new-password"
            required
            value={form.password}
            onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
            placeholder={t("g1.register.passwordPlaceholder")}
          />
          <AuthPasswordField
            id="register-confirm-password"
            error={errorFor("register-confirm-password")}
            label={t("g1.register.confirmPassword")}
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder={t("g1.register.confirmPasswordPlaceholder")}
          />
        </div>

        {!isStudent && (
          <div className="flex gap-2.5 rounded-eb-lg bg-warning-bg px-[14px] py-3">
            <Info
              aria-hidden="true"
              size={16}
              absoluteStrokeWidth
              strokeWidth={1.3}
              className="shrink-0 text-status-approved-text"
            />
            <p className="min-w-0 flex-1 text-[12px] leading-4 font-normal text-ink">{t("g1.register.lecturerNote")}</p>
          </div>
        )}

        <AuthSubmitButton disabled={loading}>{loading ? t("g1.register.submitting") : t("g1.register.submit")}</AuthSubmitButton>

        <div className="pt-1">
          <SocialSignIn
            dividerLabel={t("g1.social.divider")}
            googleLabel={t("g1.social.google")}
            microsoftLabel={t("g1.social.microsoft")}
            onGoogle={handleSso}
            onMicrosoft={handleSso}
          />
        </div>

        <AuthAccountSwitch prompt={t("g1.register.haveAccount")} linkLabel={t("g1.register.loginLink")} to={PATHS.AUTH.LOGIN} />
      </form>
    </AuthSplitLayout>
  );
}
