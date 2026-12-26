import { Component, computed, inject, input, model, output } from '@angular/core';

import { FaIconComponent, IconDefinition } from '@fortawesome/angular-fontawesome';
import { TranslatePipe } from '@ngx-translate/core';

import { textOf } from '../../forms/filters';
import { LanguageService } from '../../i18n/language.service';
import { LANGUAGE_CODES, LanguageCode } from '../../i18n/languages';
import { TypeNames } from '../../model/meal/type';

/** One meal type in the types dialog: its name in each language, a button that saves them, and why they were refused. */
@Component({
	selector: 'app-type-names',
	templateUrl: './type-names.component.html',
	imports: [FaIconComponent, TranslatePipe],
})
export class TypeNamesComponent {
	private readonly locale = inject(LanguageService).locale;

	public readonly names = model.required<TypeNames>();
	/** The translation key of the placeholders, a text with the name of the language as its parameter. */
	public readonly placeholder = input.required<string>();
	/** What the button does, already translated. */
	public readonly action = input.required<string>();
	public readonly icon = input.required<IconDefinition>();
	/** The refusals of every type in the dialog, by field with this type's suffix. */
	public readonly errors = input.required<ReadonlyMap<string, string>>();
	public readonly errorSuffix = input('');
	public readonly renamed = input(false);
	public readonly submitted = output<void>();

	/** The languages a type is named in, each with its name in the current language. */
	protected readonly languages = computed(() => {
		const names = new Intl.DisplayNames(this.locale(), { type: 'language' });

		return LANGUAGE_CODES.map((code) => ({ code, name: names.of(code) ?? code }));
	});
	protected readonly textOf = textOf;
	protected readonly refused = computed(() =>
		LANGUAGE_CODES.filter((language) => this.errors().has(fieldOf(language) + this.errorSuffix())),
	);
	/** Each reason once, though several names may be refused for the same one. */
	protected readonly reasons = computed(() => [
		...new Set(
			[...LANGUAGE_CODES.map(fieldOf), 'image', 'type']
				.map((field) => this.errors().get(field + this.errorSuffix()))
				.filter((reason) => reason !== undefined),
		),
	]);

	protected change(language: LanguageCode, event: Event): void {
		this.names.update((names) => ({ ...names, [language]: textOf(event) }));
	}
}

/** The field the backend reports a refused name under. */
function fieldOf(language: LanguageCode): string {
	return `names[${language}]`;
}
