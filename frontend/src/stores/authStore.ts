/**
 * EduBranch AI — Authentication State Store (Zustand + Dual Storage Persist)
 *
 * Storage lifecycle:
 * - When `rememberMe !== false` (or when `sessionStorage` is unavailable in Node test harnesses),
 *   persists session to `localStorage`.
 * - When `rememberMe === false` and `sessionStorage` is available, persists session exclusively
 *   to `sessionStorage` (removing any stale `localStorage` entry).
 * - Hydration checks `localStorage` first, then `sessionStorage`.
 * - `logout()` clears both storages synchronously.
 */

import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import type { User } from "@/types";

export const AUTH_STORAGE_KEY = "edubranch-auth";
const EPHEMERAL_USER_KEY_PREFIXES = ["edubranch:review-draft:", "edubranch-oauth-context"] as const;

function purgeEphemeralUserCaches(storage: Storage | null): void {
  if (!storage) return;
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (key && EPHEMERAL_USER_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) {
        toRemove.push(key);
      }
    }
    for (const key of toRemove) {
      storage.removeItem(key);
    }
  } catch {
    // ignore storage access errors
  }
}

const logoutListeners = new Set<() => void>();

/** Register a callback invoked synchronously whenever logout() executes. */
export function onAuthLogout(callback: () => void): () => void {
  logoutListeners.add(callback);
  return () => {
    logoutListeners.delete(callback);
  };
}

function getLocalStorageSafe(): Storage | null {
  try {
    if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
    if (typeof globalThis !== "undefined" && (globalThis as any).localStorage) {
      return (globalThis as any).localStorage as Storage;
    }
  } catch {
    // ignore storage access errors
  }
  return null;
}

function getSessionStorageSafe(): Storage | null {
  try {
    if (typeof window !== "undefined" && window.sessionStorage) return window.sessionStorage;
    if (typeof globalThis !== "undefined" && (globalThis as any).sessionStorage) {
      return (globalThis as any).sessionStorage as Storage;
    }
  } catch {
    // ignore storage access errors
  }
  return null;
}

const dualAuthStorage: StateStorage = {
  getItem: (name: string): string | null => {
    const local = getLocalStorageSafe();
    const fromLocal = local?.getItem(name) ?? null;
    if (fromLocal !== null) return fromLocal;
    const session = getSessionStorageSafe();
    return session?.getItem(name) ?? null;
  },
  setItem: (name: string, value: string): void => {
    const local = getLocalStorageSafe();
    const session = getSessionStorageSafe();
    let rememberMe = true;
    try {
      const parsed = JSON.parse(value);
      if (parsed?.state && typeof parsed.state.rememberMe === "boolean") {
        rememberMe = parsed.state.rememberMe;
      }
    } catch {
      rememberMe = true;
    }

    if (rememberMe === false && session) {
      session.setItem(name, value);
      local?.removeItem(name);
    } else if (local) {
      local.setItem(name, value);
      session?.removeItem(name);
    }
  },
  removeItem: (name: string): void => {
    getLocalStorageSafe()?.removeItem(name);
    getSessionStorageSafe()?.removeItem(name);
  },
};

export interface LoginPersistOptions {
  rememberMe?: boolean;
}

export interface LogoutOptions {
  preserveReturnLocation?: boolean;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  rememberMe: boolean;
  isAuthenticated: boolean;
  /** True after an API call returned 401 while signed in (Figma 01.6 dialog). Not persisted. */
  sessionExpired: boolean;
  /** True immediately after an explicit user sign-out so PrivateRoute suppresses state.from. Not persisted. */
  explicitLogout: boolean;

  // Actions
  setUser: (user: User) => void;
  setTokens: (accessToken: string, refreshToken?: string) => void;
  login: (
    user: User,
    accessToken: string,
    refreshTokenOrOptions?: string | LoginPersistOptions,
    options?: LoginPersistOptions,
  ) => void;
  logout: (options?: LogoutOptions) => void;
  markSessionExpired: () => void;

  // Computed helpers
  isLecturer: () => boolean;
  isStudent: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      rememberMe: true,
      isAuthenticated: false,
      sessionExpired: false,
      explicitLogout: false,

      setUser: (user) => set({ user, isAuthenticated: true, explicitLogout: false }),

      setTokens: (accessToken, refreshToken) =>
        set({ accessToken, refreshToken: refreshToken ?? null }),

      login: (user, accessToken, refreshTokenOrOptions, options) => {
        const refreshToken =
          typeof refreshTokenOrOptions === "string" ? refreshTokenOrOptions : null;
        const resolvedOptions =
          typeof refreshTokenOrOptions === "object" && refreshTokenOrOptions !== null
            ? refreshTokenOrOptions
            : options;
        const rememberMe =
          resolvedOptions?.rememberMe !== undefined ? Boolean(resolvedOptions.rememberMe) : true;

        set({
          user,
          accessToken,
          refreshToken,
          rememberMe,
          isAuthenticated: true,
          sessionExpired: false,
          explicitLogout: false,
        });
      },

      logout: (options) => {
        purgeEphemeralUserCaches(getLocalStorageSafe());
        purgeEphemeralUserCaches(getSessionStorageSafe());
        logoutListeners.forEach((fn) => {
          try {
            fn();
          } catch {
            // ignore subscriber errors
          }
        });
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          rememberMe: true,
          isAuthenticated: false,
          sessionExpired: false,
          explicitLogout: !options?.preserveReturnLocation,
        });
        dualAuthStorage.removeItem(AUTH_STORAGE_KEY);
      },

      markSessionExpired: () => {
        if (get().isAuthenticated) set({ sessionExpired: true });
      },

      isLecturer: () => get().user?.role === "LECTURER",
      isStudent: () => get().user?.role === "STUDENT",
    }),
    {
      name: AUTH_STORAGE_KEY,
      storage: createJSONStorage(() => dualAuthStorage),
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        rememberMe: state.rememberMe,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);
