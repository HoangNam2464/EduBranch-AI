import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Bell, CheckCheck, Search, SlidersHorizontal } from "lucide-react";
import { cx, FOCUS_RING, LanguageSwitcher } from "@/components/ds";
import { formatDateTime, isValidDate } from "@/components/feedback/stateFormat";
import { HEADER_FOCUS, HEADER_ICON_BUTTON } from "@/layouts/shell/headerButtonStyles";
import { notificationService } from "@/services/notificationService";
import { useAuthStore } from "@/stores/authStore";
import type { NotificationItem } from "@/types";

/*
 * Figma: `EB/Header Actions` (762×40, gap 12) — shared by the three roles.
 * Search 320×40 · Language VI|EN 78×40 · Notifications · Settings (40×40)
 * · divider · account (avatar 40 + name/role).
 */

const FOCUS = HEADER_FOCUS;
const ICON_BUTTON = HEADER_ICON_BUTTON;

interface HeaderActionsProps {
  searchPlaceholder: string;
  userName: string;
  roleLabel: string;
  initials: string;
  profilePath: string;
  settingsPath: string;
  /** Unread notifications fallback prop when not yet fetched; red dot only shows when > 0. */
  unreadCount?: number;
}

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

/** Below this width the search is a 40×40 button that opens the field, so the page title keeps its room. */
const INLINE_SEARCH_QUERY = "(min-width: 1280px)";

function formatNotificationTimestamp(iso: string): string {
  const parsed = new Date(iso);
  return isValidDate(parsed) ? formatDateTime(parsed) : iso;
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

  // Only used below 1280 px, where the search field opens as a panel under its button.
  const [searchOpen, setSearchOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [liveUnreadCount, setLiveUnreadCount] = useState<number | null>(null);
  const [trayLoading, setTrayLoading] = useState(false);
  const [trayError, setTrayError] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const urlQuery = new URLSearchParams(location.search).get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const [syncedQuery, setSyncedQuery] = useState(urlQuery);

  // Keep the box in sync when the URL query changes (e.g. "Xóa tìm kiếm" on a page).
  if (urlQuery !== syncedQuery) {
    setSyncedQuery(urlQuery);
    setQuery(urlQuery);
  }

  const refreshNotifications = useCallback(async (showSpinner = false) => {
    if (!canPollNotifications) return;
    if (showSpinner) setTrayLoading(true);
    setTrayError(false);
    try {
      const data = await notificationService.getNotifications();
      setNotifications(data.items);
      setLiveUnreadCount(data.unreadCount);
    } catch {
      if (showSpinner) setTrayError(true);
    } finally {
      if (showSpinner) setTrayLoading(false);
    }
  }, [canPollNotifications]);

  useEffect(() => {
    if (!canPollNotifications) {
      setNotifications([]);
      setLiveUnreadCount(null);
      return;
    }
    void refreshNotifications(false);
  }, [canPollNotifications, location.pathname, refreshNotifications]);

  // Ctrl K / ⌘K focuses the search box.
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

  // Opened search panel: focus the field; a click outside the header actions closes it.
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

  // Opened notification popover: close on outside pointerdown or Escape.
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

  function closeSearch() {
    setSearchOpen(false);
    toggleRef.current?.focus();
  }

  function handleToggleBell() {
    const nextOpen = !bellOpen;
    setBellOpen(nextOpen);
    if (nextOpen) {
      setSearchOpen(false);
      void refreshNotifications(notifications.length === 0);
    }
  }

  async function handleMarkAllRead() {
    if (markingAll) return;
    setMarkingAll(true);
    try {
      await notificationService.markAllRead();
      const nowIso = new Date().toISOString();
      setNotifications((prev) => prev.map((n) => (n.readAt ? n : { ...n, readAt: nowIso })));
      setLiveUnreadCount(0);
    } catch {
      // Keep current unread state if server call fails
    } finally {
      setMarkingAll(false);
    }
  }

  async function handleSelectNotification(item: NotificationItem) {
    if (!item.readAt) {
      try {
        const res = await notificationService.markRead(item.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, readAt: res.readAt } : n)),
        );
        setLiveUnreadCount(res.unreadCount);
      } catch {
        // Proceed with navigation even if markRead fails transiently
      }
    }
    setBellOpen(false);
    if (item.linkPath) {
      navigate(item.linkPath);
    }
  }

  // Search runs on the current screen: the keyword is written to ?q= and screens filter by it.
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

  const effectiveUnreadCount = liveUnreadCount !== null ? liveUnreadCount : unreadCount;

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
        className={`h-10 max-w-56 min-[1440px]:max-w-80 xl:static xl:mt-0 xl:block xl:w-40 xl:grow xl:shadow-none ${
          searchOpen ? "absolute top-full right-0 z-30 mt-3 w-80 max-xl:max-w-none rounded-[10px] shadow-eb-dialog" : "hidden"
        }`}
      >
        <label
          className={`flex h-10 w-full items-center gap-2.5 rounded-[10px] border border-line bg-surface-muted pr-2 pl-3.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus`}
        >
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
            className="absolute top-full right-0 z-40 mt-3 flex w-[min(360px,calc(100vw-24px))] flex-col gap-3 rounded-eb-lg border border-line bg-surface p-4 shadow-eb-dialog"
          >
            <div className="flex items-center justify-between gap-2 border-b border-line pb-2.5">
              <span className="text-[14px] leading-5 font-medium text-ink">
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

            {trayLoading ? (
              <p role="status" className="py-6 text-center text-[13px] leading-5 text-ink-secondary">
                {t("shell.notificationTray.loading")}
              </p>
            ) : trayError ? (
              <p role="alert" className="py-6 text-center text-[13px] leading-5 text-error-text">
                {t("shell.notificationTray.error")}
              </p>
            ) : notifications.length === 0 ? (
              <p className="py-6 text-center text-[13px] leading-5 text-ink-secondary">
                {t("shell.notificationTray.empty")}
              </p>
            ) : (
              <ul className="flex max-h-80 flex-col gap-1.5 overflow-y-auto pr-0.5">
                {notifications.map((item) => {
                  const isUnread = !item.readAt;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => void handleSelectNotification(item)}
                        className={cx(
                          "flex w-full cursor-pointer flex-col gap-1 rounded-eb-md p-3 text-left transition-colors",
                          isUnread ? "bg-selected/70 hover:bg-selected" : "bg-canvas/50 hover:bg-surface-hover",
                          FOCUS_RING,
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[13px] leading-5 font-medium wrap-anywhere text-ink">
                            {item.title}
                          </span>
                          {isUnread && (
                            <span
                              title={t("shell.notificationTray.unreadBadge")}
                              aria-label={t("shell.notificationTray.unreadBadge")}
                              className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                            />
                          )}
                        </div>
                        <p className="text-[12px] leading-4 wrap-anywhere text-ink-secondary">
                          {item.body}
                        </p>
                        <span className="text-[11px] leading-4 text-ink-muted">
                          {formatNotificationTimestamp(item.createdAt)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {settingsPath !== profilePath && authUser?.role === "ADMIN" && (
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
          <span className="truncate text-xs leading-4 font-normal text-ink-muted">{roleLabel}</span>
        </span>
      </Link>
    </div>
  );
}
