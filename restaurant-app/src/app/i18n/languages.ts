import { LocaleInput } from '@fullcalendar/core';
import enGbLocale from '@fullcalendar/core/locales/en-gb';
import plLocale from '@fullcalendar/core/locales/pl';

interface LanguageSettings {
	/** The language's name in itself, as the language switcher shows it whatever the current language. */
	name: string;
	/** The locale that dates, times and amounts are formatted in. */
	locale: string;
	/** FullCalendar's texts and formats. */
	calendar: LocaleInput;
}

/** Everything the app has to know about each language besides its texts, by the name of its text file. */
export const LANGUAGE_SETTINGS = {
	pl: { name: 'Polski', locale: 'pl-PL', calendar: plLocale },
	en: { name: 'English', locale: 'en-GB', calendar: enGbLocale },
} satisfies Record<string, LanguageSettings>;

export type Language = keyof typeof LANGUAGE_SETTINGS;

/** A language as the backend spells it. */
export type LanguageCode = Uppercase<Language>;

/** The languages the app has texts for; the first is used when nothing else fits. */
export const LANGUAGES: readonly Language[] = Object.keys(LANGUAGE_SETTINGS).filter(isLanguage);

export const LANGUAGE_CODES: readonly LanguageCode[] = LANGUAGES.map((language) => language.toUpperCase()).filter(
	isLanguageCode,
);

export function isLanguage(value: string | null | undefined): value is Language {
	return value != null && Object.hasOwn(LANGUAGE_SETTINGS, value);
}

function isLanguageCode(value: string): value is LanguageCode {
	return isLanguage(value.toLowerCase());
}
