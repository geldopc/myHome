import { DEFAULT_LANGUAGE, FALLBACK_LANGUAGE, resources } from "@myhome/locales";
import i18next from "i18next";
import { initReactI18next } from "react-i18next";

let initialized = false;

// Setup i18n (Épico 12, P0) — call once at app startup (before the first
// render that uses useTranslation()). Idempotent so it's safe to call from
// both the native and web entry points without guarding at each call site.
export function initI18n(): typeof i18next {
  if (!initialized) {
    i18next.use(initReactI18next).init({
      resources,
      lng: DEFAULT_LANGUAGE,
      fallbackLng: FALLBACK_LANGUAGE,
      ns: ["common"],
      defaultNS: "common",
      interpolation: { escapeValue: false },
    });
    initialized = true;
  }
  return i18next;
}
