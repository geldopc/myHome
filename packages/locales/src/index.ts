import en from "./en/common.json" with { type: "json" };
import es from "./es/common.json" with { type: "json" };
import fr from "./fr/common.json" with { type: "json" };
import ptBR from "./pt-BR/common.json" with { type: "json" };

export const SUPPORTED_LANGUAGES = ["pt-BR", "en", "es", "fr"] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: SupportedLanguage = "pt-BR";
export const FALLBACK_LANGUAGE: SupportedLanguage = "en";

// One namespace ("common") per language for now — split further only if a
// screen/domain ends up with enough strings to warrant its own namespace.
export const resources = {
  "pt-BR": { common: ptBR },
  en: { common: en },
  es: { common: es },
  fr: { common: fr },
} satisfies Record<SupportedLanguage, { common: Record<string, string> }>;
