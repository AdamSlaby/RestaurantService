import { Component, inject } from '@angular/core';

import { TranslatePipe } from '@ngx-translate/core';

import { textOf } from '../../forms/filters';
import { LanguageService } from '../../i18n/language.service';
import { LANGUAGE_SETTINGS, LANGUAGES } from '../../i18n/languages';

/** A select of the app's languages, each named in itself; choosing one switches the app and remembers it. */
@Component({
	selector: 'app-language-switcher',
	templateUrl: './language-switcher.component.html',
	imports: [TranslatePipe],
})
export class LanguageSwitcherComponent {
	private readonly languageService = inject(LanguageService);

	protected readonly current = this.languageService.language;
	protected readonly languages = LANGUAGES;
	protected readonly settings = LANGUAGE_SETTINGS;

	protected choose(event: Event): void {
		const chosen = textOf(event);
		const language = this.languages.find((each) => each === chosen);

		if (language) {
			void this.languageService.use(language);
		}
	}
}
