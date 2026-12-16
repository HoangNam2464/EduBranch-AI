import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import vi from "@/locales/vi.json";
import en from "@/locales/en.json";

export const SUPPORTED_LANGUAGES = ["vi", "en"] as const;
export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number];
export const DEFAULT_LANGUAGE: AppLanguage = "vi";
export const LANGUAGE_STORAGE_KEY = "edubranch-lang";

export const LANGUAGE_NAMES: Record<AppLanguage, string> = {
  vi: "Tiếng Việt",
  en: "English",
};

export function syncDocumentLanguage(lang?: string | null): void {
  if (typeof document !== "undefined" && document.documentElement) {
    document.documentElement.lang = lang || DEFAULT_LANGUAGE;
  }
}

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      vi: { translation: vi },
      en: { translation: en },
    },
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: [...SUPPORTED_LANGUAGES],
    load: "languageOnly",
    nonExplicitSupportedLngs: true,
    interpolation: { escapeValue: false },
    detection: {
      order: ["localStorage"],
      caches: ["localStorage"],
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
    },
  })
  .then(() => {
    syncDocumentLanguage(i18n.resolvedLanguage ?? i18n.language);
  });

if (i18n.isInitialized) {
  syncDocumentLanguage(i18n.resolvedLanguage ?? i18n.language);
}

i18n.on("languageChanged", (lng: string) => {
  syncDocumentLanguage(lng);
});

export default i18n;
