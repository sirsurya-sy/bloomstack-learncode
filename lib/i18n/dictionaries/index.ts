import type { Locale } from "@/lib/i18n/locales";

import { enDictionary } from "./en";
import { idDictionary } from "./id";
import type { Dictionary } from "./types";

const dictionaries: Record<Locale, Dictionary> = {
  en: enDictionary,
  id: idDictionary,
};

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export type { Dictionary };
