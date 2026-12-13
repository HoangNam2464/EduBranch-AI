import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, Bell, Check, CheckCheck, ExternalLink, Search } from "lucide-react";
import { cx, FOCUS_RING, LanguageSwitcher, SPRING_OVERLAY, SPRING_PILL } from "@/components/ds";
import { formatDateTime, isValidDate } from "@/components/feedback/stateFormat";
import { CommandSearchModal, supportsInlineQueryFilter } from "@/layouts/shell/CommandSearchModal";
import { HEADER_FOCUS, HEADER_ICON_BUTTON } from "@/layouts/shell/headerButtonStyles";
import { PATHS } from "@/routes/paths";
import { ADMIN_ALERTS_UPDATED_EVENT, adminService } from "@/services/adminService";
import type { AdminAlertState } from "@/services/mappers/adminOverview";
import { notificationService } from "@/services/notificationService";
import { useAuthStore } from "@/stores/authStore";
import type { NotificationItem } from "@/types";

const FOCUS = HEADER_FOCUS;
const ICON_BUTTON = HEADER_ICON_BUTTON;

interface HeaderActionsProps {
  searchPlaceholder: string;
  userName: string;
  roleLabel: string;
  initials: string;
  profilePath: string;
  settingsPath: string;
  unreadCount?: number;
}

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

function formatNotificationTimestamp(iso: string): string {
  const parsed = new Date(iso);
  return isValidDate(parsed) ? formatDateTime(parsed) : iso;
}

export function formatAdminAlertLabel(
  alert: Pick<AdminAlertState, "type" | "count" | "courseCodes">,
  t: (key: string, opts?: Record<string, unknown>) => string,
): string {
  const base =
    alert.type === "pending_lecturer"
      ? `${t("g6.users.filterVerification.pending")} (${alert.count})`
      : alert.type === "ai_generation_failure"
        ? t("g6.dashboard.kpi.aiErrors", { count: alert.count })
        : t(`g6.dashboard.alerts.${alert.type}`, { count: alert.count });
  if (alert.courseCodes && alert.courseCodes.length > 0) {
    return `${base} (${alert.courseCodes.join(", ")})`;
  }
  return base;
}

export function HeaderActions({
  searchPlaceholder,
  userName,
  roleLabel,
  initials,
  profilePath,
  unreadCount = 0,
}: HeaderActionsProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authUser = useAuthStore((s) => s.user);
  const isAdmin = authUser?.role === "ADMIN";
  const canPollNotifications =
    isAuthenticated &&
    Boolean(authUser?.id) &&
    !(
      authUser?.role === "LECTURER" &&
      (authUser.lecturerVerificationStatus === "PENDING" ||
        authUser.lecturerVerificationStatus === "REJECTED")
    );

  const rootRef = useRef<HTMLDivElement>(null);
  const bellButtonRef = useRef<HTMLButtonElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const trayId = useId();
  const reduced = useReducedMotion() ?? false;

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [trayTab, setTrayTab] = useState<"UNREAD" | "ALL">("ALL");
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [adminAlerts, setAdminAlerts] = useState<AdminAlertState[]>([]);
  const [liveUnreadCount, setLiveUnreadCount] = useState<number | null>(null);
  const [trayLoading, setTrayLoading] = useState(false);
  const [trayError, setTrayError] = useState(false);
  const [readFailed, setReadFailed] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [pendingItemIds, setPendingItemIds] = useState<Record<string, boolean>>({});

  const notificationRequest = useRef(0);
  const markingSingle = Object.values(pendingItemIds).some(Boolean);

  const rawUrlQuery = new URLSearchParams(location.search).get("q") ?? "";
  const urlQuery = supportsInlineQueryFilter(location.pathname) ? rawUrlQuery : "";

  const refreshNotifications = useCallback(
    async (showSpinner = false) => {
      if (!canPollNotifications) return;
      const request = ++notificationRequest.current;
      setTrayLoading(showSpinner);
      setTrayError(false);
      try {
        const [notifData, adminOverview] = await Promise.all([
          notificationService.getNotifications(),
          isAdmin ? adminService.getOverview("7d").catch(() => null) : Promise.resolve(null),
        ]);
        if (request !== notificationRequest.current) return;
        setNotifications(notifData.items);
        setLiveUnreadCount(notifData.unreadCount);
        if (adminOverview) {
          setAdminAlerts(adminOverview.alertStates);
        } else if (!isAdmin) {
          setAdminAlerts([]);
        }
      } catch {
        if (showSpinner && request === notificationRequest.current) setTrayError(true);
      } finally {
        if (request === notificationRequest.current) setTrayLoading(false);
      }
    },
    [canPollNotifications, isAdmin],
  );

  useEffect(() => {
    if (!canPollNotifications) {
      notificationRequest.current++;
      setNotifications([]);
      setAdminAlerts([]);
      setLiveUnreadCount(null);
      return;
    }
    void refreshNotifications(false);
  }, [canPollNotifications, location.pathname, refreshNotifications]);

  useEffect(() => {
    if (!isAdmin) return;
    function onAdminAlertsUpdated(event: Event) {
      const detail = (event as CustomEvent<AdminAlertState[]>).detail;
      if (Array.isArray(detail)) {
        setAdminAlerts(detail);
      }
    }
    window.addEventListener(ADMIN_ALERTS_UPDATED_EVENT, onAdminAlertsUpdated);
    return () => window.removeEventListener(ADMIN_ALERTS_UPDATED_EVENT, onAdminAlertsUpdated);
  }, [isAdmin]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setBellOpen(false);
        setPaletteOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!bellOpen) return;
    trayRef.current?.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"]')?.focus();
    function onFocusIn(event: FocusEvent) {
      if (!trayRef.current?.contains(event.target as Node) && event.target !== bellButtonRef.current) {
        setBellOpen(false);
      }
    }
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (!trayRef.current?.contains(target) && !bellButtonRef.current?.contains(target)) {
        setBellOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setBellOpen(false);
        bellButtonRef.current?.focus();
      }
    }
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [bellOpen]);

  const notifUnreadCount = liveUnreadCount !== null ? liveUnreadCount : unreadCount;
  const unacknowledgedAlertCount = isAdmin ? adminAlerts.filter((a) => !a.acknowledgedAt).length : 0;
  const effectiveUnreadCount = notifUnreadCount;

  function handleToggleBell() {
    const nextOpen = !bellOpen;
    setBellOpen(nextOpen);
    if (nextOpen) {
      setReadFailed(false);
      setPaletteOpen(false);
      setTrayTab(notifUnreadCount > 0 ? "UNREAD" : "ALL");
      void refreshNotifications(notifications.length === 0);
    }
  }

  async function handleMarkSingleRead(item: NotificationItem) {
    if (item.readAt || markingSingle || markingAll) return false;
    setReadFailed(false);
    setPendingItemIds((prev) => ({ ...prev, [item.id]: true }));
    try {
      const res = await notificationService.markRead(item.id);
      notificationRequest.current++;
      setTrayLoading(false);
      setNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, readAt: res.readAt } : n)));
      setLiveUnreadCount(res.unreadCount);
      if (res.unreadCount > 0) void refreshNotifications();
      return true;
    } catch {
      setReadFailed(true);
      return false;
    } finally {
      setPendingItemIds((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    }
  }

  async function handleMarkAllRead() {
    if (markingAll || markingSingle || notifUnreadCount <= 0) return;
    setReadFailed(false);
    setMarkingAll(true);
    try {
      await notificationService.markAllRead();
      notificationRequest.current++;
      setTrayLoading(false);
      const nowIso = new Date().toISOString();
      setNotifications((prev) => prev.map((n) => (n.readAt ? n : { ...n, readAt: nowIso })));
      setLiveUnreadCount(0);
      setTrayTab("ALL");
    } catch {
      setReadFailed(true);
    } finally {
      setMarkingAll(false);
    }
  }

  async function handleSelectNotification(item: NotificationItem) {
    if (!item.readAt && !(await handleMarkSingleRead(item))) return;
    setBellOpen(false);
    if (item.linkPath) {
      navigate(item.linkPath);
    }
  }

  const visibleNotifications =
    trayTab === "UNREAD" ? notifications.filter((n) => !n.readAt) : notifications;
  const totalHistoryCount = notifications.length;

  return (
    <div ref={rootRef} className="relative flex h-10 min-w-0 items-center justify-end gap-1.5 sm:gap-2.5 md:gap-3">
      <button
        type="button"
        className={`${ICON_BUTTON} xl:hidden`}
        aria-label={t("shell.searchLabel")}
        title={`${t("shell.searchLabel")} (${isMac ? "⌘K" : "Ctrl+K"})`}
        aria-haspopup="dialog"
        aria-expanded={paletteOpen}
        onClick={() => {
          setBellOpen(false);
          setPaletteOpen(true);
        }}
      >
        <Search size={18} strokeWidth={2.13} aria-hidden="true" />
      </button>

      <button
        type="button"
        aria-label={t("shell.searchLabel")}
        aria-haspopup="dialog"
        aria-expanded={paletteOpen}
        onClick={() => {
          setBellOpen(false);
          setPaletteOpen(true);
        }}
        className={cx(
          "hidden h-10 cursor-pointer items-center gap-2.5 rounded-[10px] border border-line bg-surface-muted/90 pr-2 pl-3.5 text-left transition-colors duration-150 hover:border-line-strong hover:bg-surface-hover xl:flex xl:w-76 min-[1440px]:w-[348px]",
          FOCUS_RING,
        )}
      >
        <Search size={17} strokeWidth={2.05} className="shrink-0 text-ink-secondary" aria-hidden="true" />
        <span
          className={cx(
            "min-w-0 flex-1 truncate text-[13.5px] leading-5",
            urlQuery ? "font-medium text-ink" : "text-ink-secondary",
          )}
        >
          {urlQuery || searchPlaceholder}
        </span>
        <kbd className="flex h-6 shrink-0 items-center rounded-eb-sm border border-line bg-surface px-2 font-sans text-[11px] leading-4 font-semibold text-ink-secondary shadow-[0_1px_1px_rgb(32_33_36/0.04)]">
          {isMac ? "⌘ K" : "Ctrl K"}
        </kbd>
      </button>

      <CommandSearchModal
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        role={authUser?.role ?? "STUDENT"}
        userId={authUser?.id}
        placeholder={searchPlaceholder}
        initialQuery={urlQuery}
      />

      <LanguageSwitcher className="shrink-0" />

      <div className="relative shrink-0">
        <button
          ref={bellButtonRef}
          type="button"
          className={ICON_BUTTON}
          aria-label={
            effectiveUnreadCount > 0
              ? t("shell.notificationsUnread", { count: effectiveUnreadCount })
              : t("shell.notifications")
          }
          aria-expanded={bellOpen}
          aria-haspopup="dialog"
          aria-controls={bellOpen ? trayId : undefined}
          title={t("shell.notifications")}
          onClick={handleToggleBell}
        >
          <Bell size={18} strokeWidth={1.78} aria-hidden="true" />
          {effectiveUnreadCount > 0 && (
            <span
              className="absolute -top-0.5 -right-0.5 flex min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] leading-4 font-medium tabular-nums text-ink-inverse ring-2 ring-white"
              aria-hidden="true"
            >
              {effectiveUnreadCount > 99 ? "99+" : effectiveUnreadCount}
            </span>
          )}
        </button>

        <AnimatePresence>
          {bellOpen && (
            <motion.div
              ref={trayRef}
              id={trayId}
              role="dialog"
              aria-label={t("shell.notificationTray.title")}
              initial={reduced ? false : { opacity: 0, scale: 0.97, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, scale: 0.98, y: 4 }}
              transition={SPRING_OVERLAY}
              className="fixed inset-x-3 top-18 z-40 flex max-h-[calc(100dvh-5rem)] flex-col overflow-y-auto sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-3 sm:w-[410px] origin-top-right gap-3 rounded-eb-lg border border-line bg-surface p-4 shadow-eb-dialog"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft pb-2.5">
                <span className="text-[15px] leading-5 font-semibold text-ink">
                  {t("shell.notificationTray.title")}
                </span>
                {effectiveUnreadCount > 0 && (
                  <button
                    type="button"
                    disabled={markingAll || markingSingle}
                    onClick={() => void handleMarkAllRead()}
                    className={cx(
                      "inline-flex cursor-pointer items-center gap-1 rounded-eb-sm px-2 py-1 text-[12px] leading-4 font-medium whitespace-nowrap text-link hover:bg-selected disabled:opacity-60",
                      FOCUS_RING,
                    )}
                  >
                    <CheckCheck size={14} aria-hidden="true" />
                    <span>{t("shell.notificationTray.markAllRead")}</span>
                  </button>
                )}
              </div>

              <div role="tablist" aria-label={t("shell.notificationTray.title")} className="inline-flex w-fit items-center gap-1 rounded-full bg-canvas p-1">
                {(["UNREAD", "ALL"] as const).map((tabKey) => {
                  const selected = trayTab === tabKey;
                  const count = tabKey === "UNREAD" ? effectiveUnreadCount : totalHistoryCount;
                  const tabLabel =
                    tabKey === "UNREAD"
                      ? t("shell.notificationTray.unreadBadge")
                      : t("g4.common.all");
                  return (
                    <button
                      key={tabKey}
                      type="button"
                      role="tab"
                      id={`${trayId}-${tabKey}`}
                      aria-selected={selected}
                      aria-controls={`${trayId}-panel`}
                      tabIndex={selected ? 0 : -1}
                      onKeyDown={(event) => {
                        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
                        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
                        event.preventDefault();
                        const first = event.key === "Home" || (event.key !== "End" && tabKey === "ALL");
                        const next = first ? "UNREAD" : "ALL";
                        setTrayTab(next);
                        document.getElementById(`${trayId}-${next}`)?.focus();
                      }}
                      onClick={() => setTrayTab(tabKey)}
                      className={cx(
                        "relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[12px] leading-4 font-medium whitespace-nowrap transition-colors",
                        selected ? "text-ink-inverse" : "text-ink-secondary hover:text-ink",
                        FOCUS_RING,
                      )}
                    >
                      {selected && (
                        <motion.span
                          aria-hidden="true"
                          layoutId={reduced ? undefined : `bell-tab-${trayId}`}
                          transition={SPRING_PILL}
                          className="pointer-events-none absolute inset-0 rounded-full bg-primary"
                        />
                      )}
                      <span className="relative z-10">{tabLabel}</span>
                      <span className="relative z-10 tabular-nums">({count})</span>
                    </button>
                  );
                })}
              </div>

            {isAdmin && unacknowledgedAlertCount > 0 && (
              <Link
                to={PATHS.ADMIN.DASHBOARD}
                onClick={() => setBellOpen(false)}
                className={cx(
                  "flex items-center justify-between gap-2 rounded-eb-md border-l-3 border-warning bg-warning-bg/65 px-3 py-2 text-[12px] leading-4 font-medium text-ink transition-colors hover:bg-warning-bg",
                  FOCUS_RING,
                )}
              >
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <AlertTriangle size={14} className="shrink-0 text-warning" aria-hidden="true" />
                  <span className="truncate">{t("g6.dashboard.attentionTitle", { count: unacknowledgedAlertCount })}</span>
                </span>
                <ExternalLink size={12} className="shrink-0 text-link" aria-hidden="true" />
              </Link>
            )}

            {readFailed && (
              <p role="alert" className="text-[13px] leading-5 text-error-text">
                {t("g4.queue.errors.generic")}
              </p>
            )}
            <div
              role="tabpanel"
              id={`${trayId}-panel`}
              aria-labelledby={`${trayId}-${trayTab}`}
              tabIndex={visibleNotifications.length === 0 || trayLoading || trayError ? 0 : -1}
              className={cx("min-h-0 overflow-y-auto rounded-eb-md", FOCUS_RING)}
            >
              {trayLoading ? (
                <p role="status" className="py-6 text-center text-[13px] leading-5 text-ink-secondary">
                  {t("shell.notificationTray.loading")}
                </p>
              ) : trayError ? (
                <p role="alert" className="py-6 text-center text-[13px] leading-5 text-error-text">
                  {t("shell.notificationTray.error")}
                </p>
              ) : visibleNotifications.length === 0 ? (
                <p className="py-6 text-center text-[13px] leading-5 text-ink-secondary">
                  {t("shell.notificationTray.empty")}
                </p>
              ) : (
                <div className="flex max-h-96 flex-col gap-3 overflow-y-auto pr-0.5">
                  {visibleNotifications.length > 0 && (
                    <ul className="flex flex-col gap-1.5">
                      {visibleNotifications.map((item) => {
                        const isUnread = !item.readAt;
                        return (
                          <li
                            key={item.id}
                            className={cx(
                              "flex items-start justify-between gap-2 rounded-eb-md p-3 transition-colors",
                              isUnread
                                ? "border-l-3 border-primary bg-selected/70 hover:bg-selected"
                                : "bg-canvas/50 hover:bg-surface-hover",
                            )}
                          >
                            <button
                              type="button"
                              disabled={isUnread && (markingAll || markingSingle)}
                              onClick={() => void handleSelectNotification(item)}
                              className={cx(
                                "flex min-w-0 flex-1 cursor-pointer flex-col gap-1 text-left",
                                FOCUS_RING,
                              )}
                            >
                              <span
                                className={cx(
                                  "text-[13px] leading-5 wrap-anywhere",
                                  isUnread ? "font-semibold text-ink" : "font-normal text-ink-secondary",
                                )}
                              >
                                {item.title}
                              </span>
                              <p className="text-[12px] leading-4 wrap-anywhere text-ink-secondary">
                                {item.body}
                              </p>
                              <span className="flex items-center gap-1.5 text-[12px] leading-4 tabular-nums text-ink-secondary">
                                {isUnread ? (
                                  <span className="font-medium text-link">{t("shell.notificationTray.unreadBadge")}</span>
                                ) : (
                                  <span>{t("shell.notificationTray.readBadge")}</span>
                                )}
                                <span aria-hidden="true">·</span>
                                <span>{formatNotificationTimestamp(item.createdAt)}</span>
                              </span>
                            </button>
                            {isUnread && (
                              <button
                                type="button"
                                disabled={markingAll || markingSingle}
                                title={t("shell.notificationTray.markRead")}
                                aria-label={t("shell.notificationTray.markRead")}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleMarkSingleRead(item);
                                }}
                                className={cx(
                                  "mt-0.5 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-eb-sm bg-surface/80 text-link hover:bg-surface disabled:opacity-50",
                                  FOCUS_RING,
                                )}
                              >
                                <Check size={14} aria-hidden="true" />
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <span data-shell="divider" className="hidden h-7 w-px shrink-0 bg-line sm:block" aria-hidden="true" />

      <Link to={profilePath} className={`flex h-10 shrink-0 items-center gap-2.5 rounded-[10px] ${FOCUS}`} aria-label={t("shell.account")}>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm leading-5 font-medium text-ink-inverse">
          {initials}
        </span>
        <span className="hidden min-w-slot-identity max-w-[160px] flex-col gap-0.5 xl:flex">
          <span className="truncate text-sm leading-5 font-medium text-ink">{userName}</span>
          <span className="truncate text-xs leading-4 font-normal text-ink-secondary">{roleLabel}</span>
        </span>
      </Link>
    </div>
  );
}
