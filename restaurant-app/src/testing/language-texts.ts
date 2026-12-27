import { TranslationObject } from '@ngx-translate/core';

import { Language } from '../app/i18n/languages';
import englishTexts from '../assets/i18n/en.json';
import polishTexts from '../assets/i18n/pl.json';

/** The language files, by language. */
export const LANGUAGE_TEXTS: Record<Language, TranslationObject> = { pl: polishTexts, en: englishTexts };
