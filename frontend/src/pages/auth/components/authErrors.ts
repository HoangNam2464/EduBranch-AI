import { isAxiosError } from "axios";
import type { TFunction } from "i18next";

export function authErrorMessage(error: unknown, t: TFunction, flow: "login" | "register" | "admin"): string {
  if (isAxiosError(error)) {
    const status = error.response?.status;
    if (!error.response || status === 502 || status === 503 || status === 504) return t("g1.errors.network");
    if (status === 429) return t("g1.errors.tooManyAttempts");
    if (status === 401 && flow === "admin") return t("g6.logs.events.LOGIN_FAILED");
    if (status === 401 && flow === "login") return t("g1.errors.invalidCredentials");
    if (status === 409 && flow === "register") return t("g1.errors.emailTaken");
    if (status === 400) return t("g1.errors.invalidData");
  }
  return t("g1.errors.generic");
}
