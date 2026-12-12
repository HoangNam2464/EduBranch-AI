/**
 * Admin · Cài đặt hệ thống — Figma page EduBranch AI – Screens, frame 10.10 (536:8783).
 *
 * Real data integration with BE-032 (`adminService.getSystemSettings`, `adminService.updateSystemSettings`).
 * Platform metadata, login banner notice, support email, system limit configurations,
 * and confirmation dialog upon saving changes.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, Check } from "lucide-react";
import { Button, Dialog, Field, FOCUS_RING, Toast, ToastRegion, cx } from "@/components/ds";
import { AdminPanel } from "@/pages/admin/components/AdminPanel";
import { ErrorState, SkeletonRegion } from "@/components/feedback";
import { PATHS } from "@/routes/paths";
import { adminService, type AdminSystemSettings } from "@/services/adminService";
import { isAdminSettingsDirty, mapAdminHttpErrorToKey } from "@/pages/admin/adminErrorHelper";

export function AdminSettingsPage() {
  const { t } = useTranslation();

  const [settings, setSettings] = useState<AdminSystemSettings | null>(null);
  const [initialSettings, setInitialSettings] = useState<AdminSystemSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; title: string } | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  // Form State
  const [platformName, setPlatformName] = useState("");
  const [operatorUnit, setOperatorUnit] = useState("");
  const [loginNotice, setLoginNotice] = useState("");
  const [supportEmail, setSupportEmail] = useState("");
  const [validationAttempted, setValidationAttempted] = useState(false);
  const platformNameInput = useRef<HTMLInputElement>(null);
  const supportEmailInput = useRef<HTMLInputElement>(null);
  const invalidName = !platformName.trim();
  const invalidEmail = !/^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail.trim());

  // Confirmation Dialog
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);

  const reload = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    setReloadToken((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    adminService
      .getSystemSettings()
      .then((data) => {
        if (cancelled) return;
        setSettings(data);
        setInitialSettings(data);
        setPlatformName(data.platformName);
        setOperatorUnit(data.operatorUnit);
        setLoginNotice(data.loginNotice);
        setSupportEmail(data.supportEmail);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(mapAdminHttpErrorToKey(err));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  const handleReset = () => {
    if (!initialSettings) return;
    setValidationAttempted(false);
    setPlatformName(initialSettings.platformName);
    setOperatorUnit(initialSettings.operatorUnit);
    setLoginNotice(initialSettings.loginNotice);
    setSupportEmail(initialSettings.supportEmail);
  };

  const handleRequestSave = () => {
    setValidationAttempted(true);
    if (invalidName || invalidEmail) {
      (invalidName ? platformNameInput : supportEmailInput).current?.focus();
      return;
    }
    setIsConfirmDialogOpen(true);
  };

  const handleConfirmSave = async () => {
    setSaving(true);
    try {
      const updated = await adminService.updateSystemSettings({
        platformName,
        operatorUnit,
        loginNotice,
        supportEmail,
      });
      setSettings(updated);
      setInitialSettings(updated);
      setToast({ type: "success", title: t("g6.settings.toast.saveSuccess") });
    } catch {
      setToast({ type: "error", title: t("g6.settings.toast.saveError") });
    } finally {
      setSaving(false);
      setIsConfirmDialogOpen(false);
    }
  };

  const isDirty = isAdminSettingsDirty(initialSettings, {
    platformName,
    operatorUnit,
    loginNotice,
    supportEmail,
  });

  if (loading && !settings) {
    return (
      <div className="flex flex-1 flex-col gap-5 pb-6">
        <SkeletonRegion label={t("g6.settings.loading")} className="flex flex-col gap-5">
          <div className="h-64 rounded-eb-xl bg-surface shadow-eb-card" />
        </SkeletonRegion>
      </div>
    );
  }

  if (loadError || !settings) {
    return (
      <div className="rounded-eb-xl bg-surface p-6 shadow-eb-card">
        <ErrorState
          title={t("g6.settings.loadErrorTitle")}
          description={t(loadError || "g6.noData.apiUnavailable")}
          onRetry={reload}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-5 pb-6">
      {/* Toast Region */}
      {toast && (
        <ToastRegion>
          <Toast
            type={toast.type}
            title={toast.title}
            onClose={() => setToast(null)}
          />
        </ToastRegion>
      )}

      {/* Main Layout: 12-column responsive Settings split (Layout 8: 7 + 5) */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Left Column: Form Fields (2 cohesive panels) */}
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
          {/* Card 1: Thông tin nền tảng + Email hỗ trợ */}
          <AdminPanel title={t("g6.settings.platform")}>
            <div className="flex flex-col gap-4">
              <Field
                ref={platformNameInput}
                label={t("g6.settings.form.platformName")}
                value={platformName}
                maxLength={120}
                error={validationAttempted && invalidName ? t("g1.errors.invalidData") : undefined}
                onChange={(e) => setPlatformName(e.target.value)}
              />
              <Field
                label={t("g6.settings.form.operatorUnit")}
                value={operatorUnit}
                maxLength={200}
                placeholder={t("shell.footer.project")}
                onChange={(e) => setOperatorUnit(e.target.value)}
              />
              <Field
                ref={supportEmailInput}
                label={t("g6.settings.form.supportEmailLabel")}
                type="email"
                value={supportEmail}
                maxLength={255}
                error={validationAttempted && invalidEmail ? t("g1.errors.emailInvalid") : undefined}
                placeholder={t("shell.footer.supportEmail")}
                onChange={(e) => setSupportEmail(e.target.value)}
              />
            </div>
          </AdminPanel>

          {/* Card 2: Thông báo trên trang đăng nhập */}
          <AdminPanel title={t("g6.settings.form.loginNoticeTitle")}>
            <Field
              multiline
              label={t("g6.settings.form.loginNoticeLabel")}
              value={loginNotice}
              maxLength={500}
              onChange={(e) => setLoginNotice(e.target.value)}
              helper={t("g6.settings.form.loginNoticeHelper")}
            />
          </AdminPanel>
        </div>

        {/* Right Column: Limits & AI Policy (2 cohesive panels) */}
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-5">
          {/* Card 1: Giới hạn & đăng ký */}
          <AdminPanel title={t("g6.settings.limits")}>
            <dl className="flex flex-col divide-y divide-line-soft text-[13px]">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-secondary">{t("g6.settings.limitLabels.fileFormats")}</dt>
                <dd className="font-semibold text-ink">{settings.limits.fileFormats}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-secondary">{t("g6.settings.limitLabels.maxFileSize")}</dt>
                <dd className="font-semibold text-ink">{settings.limits.maxFileSize}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-secondary">{t("g6.settings.limitLabels.registration")}</dt>
                <dd className="font-semibold text-success-text">
                  {t(`g6.settings.registrationModes.${settings.limits.registration}`, { defaultValue: "—" })}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-secondary">{t("g6.settings.limitLabels.version")}</dt>
                <dd className="font-semibold text-ink">{settings.limits.version}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-secondary">{t("g6.settings.limitLabels.timezone")}</dt>
                <dd className="font-semibold text-ink">{settings.limits.timezone}</dd>
              </div>
            </dl>
          </AdminPanel>

          {/* Card 2: Dịch vụ AI */}
          <AdminPanel title={t("g6.settings.ai.title")}>
            <div className="flex flex-col gap-3 text-[13px]">
              <div className="flex flex-col gap-1">
                <span className="text-ink-secondary">{t("g6.settings.ai.provider")}</span>
              </div>
              <div className="flex flex-col gap-1 border-t border-line-soft pt-2.5">
                <Link
                  to={PATHS.ADMIN.AI_SERVICE}
                  className={cx(
                    "inline-flex w-fit items-center gap-1.5 font-medium text-link hover:underline",
                    FOCUS_RING,
                  )}
                >
                  <span>{t("g6.settings.ai.monitor")}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
              <p className="border-t border-line-soft pt-2.5 text-[12px] leading-4 text-ink-secondary">
                {settings.aiPolicyNote || t("g6.settings.ai.note")}
              </p>
            </div>
          </AdminPanel>
        </div>
      </div>

      {/* Action Footer Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-eb-xl bg-surface p-4 shadow-eb-card">
        <Button variant="secondary" onClick={handleReset} disabled={saving || !isDirty}>
          {t("g6.settings.actions.cancel")}
        </Button>

        <span className="text-[13px] text-ink-secondary">
          {t("g6.settings.actions.note")}
        </span>

        <Button
          variant="primary"
          leadingIcon={Check}
          onClick={handleRequestSave}
          disabled={saving || !isDirty}
        >
          {t("g6.settings.actions.save")}
        </Button>
      </div>

      {/* Confirmation Dialog */}
      <Dialog
        open={isConfirmDialogOpen}
        onClose={() => setIsConfirmDialogOpen(false)}
        type="confirm"
        title={t("g6.settings.dialog.title")}
        description={t("g6.settings.dialog.description")}
        confirmLabel={t("g6.settings.dialog.confirm")}
        cancelLabel={t("g6.settings.dialog.cancel")}
        onConfirm={handleConfirmSave}
      />
    </div>
  );
}
