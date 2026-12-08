import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AlertTriangle, Bell, Check, CheckCheck, ExternalLink, Search, SlidersHorizontal } from "lucide-react";
import { cx, FOCUS_RING, LanguageSwitcher, StatusPill } from "@/components/ds";
import { formatDateTime, isValidDate } from "@/components/feedback/stateFormat";
import { HEADER_FOCUS, HEADER_ICON_BUTTON } from "@/layouts/shell/headerButtonStyles";
import { resolveAdminAlertDestination } from "@/pages/admin/adminErrorHelper";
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
const INLINE_SEARCH_QUERY = "(min-width: 1280px)";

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
  settingsPath,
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

  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const bellButtonRef = useRef<HTMLButtonElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const searchId = useId();
  const trayId = useId();

  const [searchOpen, setSearchOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [trayTab, setTrayTab] = useState<"UNREAD" | "ALL">("ALL");
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [adminAlerts, setAdminAlerts] = useState<AdminAlertState[]>([]);
  const [liveUnreadCount, setLiveUnreadCount] = useState<number | null>(null);
  const [trayLoading, setTrayLoading] = useState(false);
  const [trayError, setTrayError] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [pendingItemIds, setPendingItemIds] = useState<Record<string, boolean>>({});

  const urlQuery = new URLSearchParams(location.search).get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const [syncedQuery, setSyncedQuery] = useState(urlQuery);

  if (urlQuery !== syncedQuery) {
    setSyncedQuery(urlQuery);
    setQuery(urlQuery);
  }

  const refreshNotifications = useCallback(
    async (showSpinner = false) => {
      if (!canPollNotifications) return;
      if (showSpinner) setTrayLoading(true);
      setTrayError(false);
      try {
        const [notifData, adminOverview] = await Promise.all([
          notificationService.getNotifications(),
          isAdmin ? adminService.getOverview("7d").catch(() => null) : Promise.resolve(null),
        ]);
        setNotifications(notifData.items);
        setLiveUnreadCount(notifData.unreadCount);
        if (adminOverview) {
          setAdminAlerts(adminOverview.alertStates);
        } else if (!isAdmin) {
          setAdminAlerts([]);
        }
      } catch {
        if (showSpinner) setTrayError(true);
      } finally {
        if (showSpinner) setTrayLoading(false);
      }
    },
    [canPollNotifications, isAdmin],
  );

  useEffect(() => {
    if (!canPollNotifications) {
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
        if (window.matchMedia(INLINE_SEARCH_QUERY).matches) {
          inputRef.current?.focus();
          inputRef.current?.select();
        } else {
          setSearchOpen(true);
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    inputRef.current?.focus();
    inputRef.current?.select();
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setSearchOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [searchOpen]);

  useEffect(() => {
    if (!bellOpen) return;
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
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [bellOpen]);

  const notifUnreadCount = liveUnreadCount !== null ? liveUnreadCount : unreadCount;
  const unacknowledgedAlertCount = isAdmin ? adminAlerts.filter((a) => !a.acknowledgedAt).length : 0;
  const effectiveUnreadCount = notifUnreadCount + unacknowledgedAlertCount;

  function closeSearch() {
    setSearchOpen(false);
    toggleRef.current?.focus();
  }

  function handleToggleBell() {
    const nextOpen = !bellOpen;
    setBellOpen(nextOpen);
    if (nextOpen) {
      setSearchOpen(false);
      setTrayTab(effectiveUnreadCount > 0 ? "UNREAD" : "ALL");
      void refreshNotifications(notifications.length === 0 && adminAlerts.length === 0);
    }
  }

  async function handleMarkSingleRead(item: NotificationItem) {
    if (item.readAt || pendingItemIds[item.id]) return;
    setPendingItemIds((prev) => ({ ...prev, [item.id]: true }));
    try {
      const res = await notificationService.markRead(item.id);
      setNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, readAt: res.readAt } : n)));
      setLiveUnreadCount(res.unreadCount);
    } catch {
      // Preserve current state if server request fails
    } finally {
      setPendingItemIds((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    }
  }

  async function handleAcknowledgeAdminAlert(alertId: string, reset = false) {
    if (pendingItemIds[alertId]) return;
    setPendingItemIds((prev) => ({ ...prev, [alertId]: true }));
    try {
      const res = await adminService.acknowledgeAlerts({ alertIds: [alertId], reset });
      setAdminAlerts(res.alertStates);
    } catch {
      // Preserve current alert state on transient failure
    } finally {
      setPendingItemIds((prev) => {
        const next = { ...prev };
        delete next[alertId];
        return next;
      });
    }
  }

  async function handleMarkAllRead() {
    if (markingAll) return;
    setMarkingAll(true);
    try {
      const tasks: Promise<unknown>[] = [];
      if (notifUnreadCount > 0) {
        tasks.push(
          notificationService.markAllRead().then(() => {
            const nowIso = new Date().toISOString();
            setNotifications((prev) => prev.map((n) => (n.readAt ? n : { ...n, readAt: nowIso })));
            setLiveUnreadCount(0);
          }),
        );
      }
      if (isAdmin && unacknowledgedAlertCount > 0) {
        tasks.push(
          adminService.acknowledgeAlerts({}).then((res) => {
            setAdminAlerts(res.alertStates);
          }),
        );
      }
      await Promise.all(tasks);
      setTrayTab("ALL");
    } catch {
      // Keep current unread state if server call fails
    } finally {
      setMarkingAll(false);
    }
  }

  async function handleSelectNotification(item: NotificationItem) {
    if (!item.readAt) {
      await handleMarkSingleRead(item);
    }
    setBellOpen(false);
    if (item.linkPath) {
      navigate(item.linkPath);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams(location.search);
    const keyword = query.trim();
    if (keyword) params.set("q", keyword);
    else params.delete("q");
    const qs = params.toString();
    navigate({ pathname: location.pathname, search: qs ? `?${qs}` : "" });
    setSearchOpen(false);
  }

  const visibleNotifications =
    trayTab === "UNREAD" ? notifications.filter((n) => !n.readAt) : notifications;
  const visibleAdminAlerts =
    trayTab === "UNREAD" ? adminAlerts.filter((a) => !a.acknowledgedAt) : adminAlerts;
  const totalHistoryCount = notifications.length + adminAlerts.length;

  return (
    <div ref={rootRef} className="relative flex h-10 min-w-0 items-center justify-end gap-3">
      <button
        ref={toggleRef}
        type="button"
        className={`${ICON_BUTTON} xl:hidden`}
        aria-label={t("shell.searchLabel")}
        title={t("shell.searchLabel")}
        aria-expanded={searchOpen}
        aria-controls={searchId}
        onClick={() => {
          setBellOpen(false);
          setSearchOpen((open) => !open);
        }}
      >
        <Search size={18} strokeWidth={2.13} aria-hidden="true" />
      </button>
      <form
        id={searchId}
        role="search"
        onSubmit={onSubmit}
        onKeyDown={(event) => {
          if (event.key === "Escape" && searchOpen) {
            event.preventDefault();
            closeSearch();
          }
        }}
        className={`h-10 xl:static xl:mt-0 xl:block xl:w-64 min-[1440px]:w-80 xl:shadow-none ${
          searchOpen ? "absolute top-full right-0 z-30 mt-3 w-80 rounded-[10px] shadow-eb-dialog" : "hidden"
        }`}
      >
        <label className="flex h-10 w-full items-center gap-2.5 rounded-[10px] border border-line bg-surface-muted pr-2 pl-3.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus">
          <Search size={18} strokeWidth={2.13} className="shrink-0 text-ink-muted" aria-hidden="true" />
          <span className="sr-only">{t("shell.searchLabel")}</span>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="min-w-0 flex-1 bg-transparent text-sm leading-5 text-ink placeholder:text-ink-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          <kbd className="flex h-6 shrink-0 items-center rounded-eb-sm border border-line bg-surface px-2 font-sans text-xs leading-4 font-medium text-ink-secondary">
            {isMac ? "⌘ K" : "Ctrl K"}
          </kbd>
        </label>
      </form>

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
              className="absolute -top-0.5 -right-0.5 flex min-w-[18px] items-center justify-center rounded-full bg-error px-1 text-[10px] leading-4 font-medium tabular-nums text-ink-inverse ring-2 ring-white"
              aria-hidden="true"
            >
              {effectiveUnreadCount > 99 ? "99+" : effectiveUnreadCount}
            </span>
          )}
        </button>

        {bellOpen && (
          <div
            ref={trayRef}
            id={trayId}
            role="dialog"
            aria-label={t("shell.notificationTray.title")}
            className="absolute top-full right-0 z-40 mt-3 flex w-[min(410px,calc(100vw-24px))] flex-col gap-3 rounded-eb-lg border border-line bg-surface p-4 shadow-eb-dialog"
          >
            <div className="flex items-center justify-between gap-2 border-b border-line-soft pb-2.5">
              <span className="text-[15px] leading-5 font-semibold text-ink">
                {t("shell.notificationTray.title")}
              </span>
              {effectiveUnreadCount > 0 && (
                <button
                  type="button"
                  disabled={markingAll}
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

            {/* Segmented Lifecycle Filter Tabs: Unread vs All / History */}
            <div role="tablist" className="flex items-center gap-1.5">
              <button
                type="button"
                role="tab"
                aria-selected={trayTab === "UNREAD"}
                onClick={() => setTrayTab("UNREAD")}
                className={cx(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[12px] leading-4 font-medium whitespace-nowrap transition-colors",
                  trayTab === "UNREAD"
                    ? "bg-primary text-ink-inverse"
                    : "bg-surface-muted text-ink-secondary hover:bg-surface-hover",
                  FOCUS_RING,
                )}
              >
                <span>{t("shell.notificationTray.unreadBadge")}</span>
                <span className="tabular-nums">({effectiveUnreadCount})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={trayTab === "ALL"}
                onClick={() => setTrayTab("ALL")}
                className={cx(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[12px] leading-4 font-medium whitespace-nowrap transition-colors",
                  trayTab === "ALL"
                    ? "bg-primary text-ink-inverse"
                    : "bg-surface-muted text-ink-secondary hover:bg-surface-hover",
                  FOCUS_RING,
                )}
              >
                <span>{t("g4.common.all")}</span>
                <span className="tabular-nums">({totalHistoryCount})</span>
              </button>
            </div>

            {trayLoading ? (
              <p role="status" className="py-6 text-center text-[13px] leading-5 text-ink-secondary">
                {t("shell.notificationTray.loading")}
              </p>
            ) : trayError ? (
              <p role="alert" className="py-6 text-center text-[13px] leading-5 text-error-text">
                {t("shell.notificationTray.error")}
              </p>
            ) : visibleAdminAlerts.length === 0 && visibleNotifications.length === 0 ? (
              <p className="py-6 text-center text-[13px] leading-5 text-ink-secondary">
                {t("shell.notificationTray.empty")}
              </p>
            ) : (
              <div className="flex max-h-96 flex-col gap-3 overflow-y-auto pr-0.5">
                {isAdmin && visibleAdminAlerts.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <span className="px-1 text-[12px] leading-4 font-semibold text-ink-secondary">
                      {t("g2.courses.details.attention")} ({visibleAdminAlerts.length})
                    </span>
                    <ul className="flex flex-col gap-1.5">
                      {visibleAdminAlerts.map((alert) => {
                        const isUnacked = !alert.acknowledgedAt;
                        const dest = resolveAdminAlertDestination(alert.type);
                        return (
                          <li
                            key={alert.id}
                            className={cx(
                              "flex flex-col gap-2 rounded-eb-md p-3 transition-colors",
                              isUnacked
                                ? "border-l-3 border-warning bg-warning-bg/70"
                                : "bg-canvas/70",
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="flex min-w-0 items-start gap-2 text-[13px] leading-5 font-medium text-ink">
                                <AlertTriangle
                                  aria-hidden="true"
                                  size={15}
                                  className={cx("mt-0.5 shrink-0", isUnacked ? "text-warning" : "text-ink-secondary")}
                                />
                                <span className="wrap-anywhere">{formatAdminAlertLabel(alert, t)}</span>
                              </span>
                              <StatusPill tone={isUnacked ? "warning" : "neutral"} size="xs">
                                {isUnacked ? t("shell.notificationTray.unreadBadge") : t("g3.status.REVIEWED")}
                              </StatusPill>
                            </div>
                            <div className="flex items-center justify-between gap-2 pl-5">
                              <Link
                                to={dest}
                                onClick={() => setBellOpen(false)}
                                className={cx(
                                  "inline-flex items-center gap-1 text-[12px] leading-4 font-medium whitespace-nowrap text-link hover:underline",
                                  FOCUS_RING,
                                )}
                              >
                                <span>{t("g6.dashboard.viewDetails")}</span>
                                <ExternalLink size={12} aria-hidden="true" />
                              </Link>
                              <button
                                type="button"
                                disabled={Boolean(pendingItemIds[alert.id])}
                                onClick={() => void handleAcknowledgeAdminAlert(alert.id, !isUnacked)}
                                className={cx(
                                  "inline-flex cursor-pointer items-center gap-1 rounded-eb-sm px-2 py-0.5 text-[12px] leading-4 font-medium whitespace-nowrap text-ink-secondary hover:bg-surface hover:text-ink disabled:opacity-50",
                                  FOCUS_RING,
                                )}
                              >
                                <Check size={12} aria-hidden="true" />
                                <span>
                                  {isUnacked ? t("g3.status.REVIEWED") : t("shell.notificationTray.unreadBadge")}
                                </span>
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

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
                                <span>{t("g3.status.REVIEWED")}</span>
                              )}
                              <span aria-hidden="true">·</span>
                              <span>{formatNotificationTimestamp(item.readAt ?? item.createdAt)}</span>
                            </span>
                          </button>
                          {isUnread && (
                            <button
                              type="button"
                              disabled={Boolean(pendingItemIds[item.id])}
                              title={t("g3.status.REVIEWED")}
                              aria-label={t("g3.status.REVIEWED")}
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
        )}
      </div>

      {settingsPath !== profilePath && isAdmin && (
        <Link to={settingsPath} className={ICON_BUTTON} aria-label={t("shell.settings")} title={t("shell.settings")}>
          <SlidersHorizontal size={18} strokeWidth={1.07} aria-hidden="true" />
        </Link>
      )}

      <span data-shell="divider" className="h-7 w-px shrink-0 bg-line" aria-hidden="true" />

      <Link to={profilePath} className={`flex h-10 shrink-0 items-center gap-2.5 rounded-[10px] ${FOCUS}`} aria-label={t("shell.account")}>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm leading-5 font-medium text-ink-inverse">
          {initials}
        </span>
        <span className="hidden max-w-[160px] flex-col gap-0.5 xl:flex">
          <span className="truncate text-sm leading-5 font-medium text-ink">{userName}</span>
          <span className="truncate text-xs leading-4 font-normal text-ink-secondary">{roleLabel}</span>
        </span>
      </Link>
    </div>
  );
}
