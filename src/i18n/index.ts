import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { en } from "./en";
import { vi } from "./vi";

export const languages = { vi: "Tiếng Việt", en: "English" } as const;
export type Language = keyof typeof languages;

const STORAGE_KEY = "mmusic-admin.language";

const isLanguage = (value: string | null | undefined): value is Language =>
  value === "vi" || value === "en";

/** What was chosen here before; else the first language of the browser that there is; else English. */
export function firstLanguage(preferred: readonly string[]): Language {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (isLanguage(stored)) return stored;
  return preferred.map((tag) => tag.slice(0, 2).toLowerCase()).find(isLanguage) ?? "en";
}

export function changeLanguage(language: Language): void {
  localStorage.setItem(STORAGE_KEY, language);
  void i18n.changeLanguage(language);
}

i18n.on("languageChanged", (language) => {
  document.documentElement.lang = language;
});

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, vi: { translation: vi } },
  lng: firstLanguage(navigator.languages),
  fallbackLng: "en",
  // React escapes what it shows.
  interpolation: { escapeValue: false },
  initAsync: false,
});

export default i18n;
