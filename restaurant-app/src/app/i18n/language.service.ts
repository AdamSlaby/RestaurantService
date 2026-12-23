import { DOCUMENT } from '@angular/common';
import { computed, inject, Service, signal } from '@angular/core';

import { TranslateService } from '@ngx-translate/core';
import { firstValueFrom, Observable, tap } from 'rxjs';

/** The languages the app has texts for; the first is used when nothing else fits. */
export const LANGUAGES = ['pl', 'en'] as const;

export type Language = (typeof LANGUAGES)[number];

/** The locale each language formats dates, times and amounts in. */
const LOCALES: Record<Language, string> = { pl: 'pl-PL', en: 'en-GB' };

/** Each language's name in that language, as a language switcher shows it whatever the current language. */
export const LANGUAGE_NAMES: Record<Language, string> = { pl: 'Polski', en: 'English' };

const STORAGE_KEY = 'language';

/** The language the app shows: the visitor's last choice, else the browser's, else Polish. */
@Service()
export class LanguageService {
	private readonly translate = inject(TranslateService);
	private readonly document = inject(DOCUMENT);
	private readonly current = signal<Language>(startLanguage());

	public readonly language = this.current.asReadonly();
	/** The locale of the current language, for `Intl` formats. */
	public readonly locale = computed(() => LOCALES[this.current()]);

	/** Loads the texts of the current language and marks the page as written in it; the app waits for them before its first page. */
	public load(): Observable<unknown> {
		const language = this.current();

		return this.translate.use(language).pipe(tap(() => this.markPage(language)));
	}

	/**
	 * Switches to `language` once its texts are loaded, and remembers it for the next visit. The service carries
	 * the switch through, so it finishes even when the control that asked for it is gone by then.
	 */
	public async use(language: Language): Promise<void> {
		await firstValueFrom(this.translate.use(language));
		localStorage.setItem(STORAGE_KEY, language);
		this.current.set(language);
		this.markPage(language);
	}

	/** The page's `lang`, so screen readers and hyphenation follow the language. */
	private markPage(language: Language): void {
		this.document.documentElement.lang = language;
	}
}

function startLanguage(): Language {
	const chosen = localStorage.getItem(STORAGE_KEY);

	if (isLanguage(chosen)) {
		return chosen;
	}

	const fromBrowser = navigator.languages.map((tag) => tag.split('-')[0]).find(isLanguage);

	return fromBrowser ?? LANGUAGES[0];
}

function isLanguage(value: string | null | undefined): value is Language {
	return LANGUAGES.some((language) => language === value);
}
