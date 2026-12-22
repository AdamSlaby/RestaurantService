import { inject, Service, signal } from '@angular/core';

import { TranslateService } from '@ngx-translate/core';
import { Observable, tap } from 'rxjs';

/** The languages the app has texts for; the first is used when nothing else fits. */
export const LANGUAGES = ['pl'] as const;

export type Language = (typeof LANGUAGES)[number];

const STORAGE_KEY = 'language';

/** The language the app shows: the visitor's last choice, else the browser's, else Polish. */
@Service()
export class LanguageService {
	private readonly translate = inject(TranslateService);
	private readonly current = signal<Language>(startLanguage());

	public readonly language = this.current.asReadonly();

	/** Loads the texts of the current language; the app waits for them before its first page. */
	public load(): Observable<unknown> {
		return this.translate.use(this.current());
	}

	/** Switches to `language` once its texts are loaded, and remembers it for the next visit. */
	public use(language: Language): Observable<unknown> {
		return this.translate.use(language).pipe(
			tap(() => {
				localStorage.setItem(STORAGE_KEY, language);
				this.current.set(language);
			}),
		);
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
