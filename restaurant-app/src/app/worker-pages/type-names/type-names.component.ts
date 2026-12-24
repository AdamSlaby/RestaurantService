import { Component, computed, input, model, output } from '@angular/core';

import { FaIconComponent, IconDefinition } from '@fortawesome/angular-fontawesome';
import { TranslatePipe } from '@ngx-translate/core';

import { textOf } from '../../forms/filters';
import { TypeNames } from '../../model/meal/type';

const FIELDS = ['namePl', 'nameEn'] as const;

/** One meal type in the types dialog: its name in each language, a button that saves them, and why they were refused. */
@Component({
	selector: 'app-type-names',
	templateUrl: './type-names.component.html',
	imports: [FaIconComponent, TranslatePipe],
})
export class TypeNamesComponent {
	public readonly names = model.required<TypeNames>();
	/** The translation keys of each field's placeholder. */
	public readonly placeholders = input.required<TypeNames>();
	/** What the button does, already translated. */
	public readonly action = input.required<string>();
	public readonly icon = input.required<IconDefinition>();
	/** The refusals of every type in the dialog, by field with this type's suffix. */
	public readonly errors = input.required<ReadonlyMap<string, string>>();
	public readonly errorSuffix = input('');
	public readonly renamed = input(false);
	public readonly submitted = output<void>();

	protected readonly fields = FIELDS;
	protected readonly textOf = textOf;
	protected readonly refused = computed(() =>
		FIELDS.filter((field) => this.errors().has(field + this.errorSuffix())),
	);
	/** Each reason once, though both names may be refused for the same one. */
	protected readonly reasons = computed(() => [
		...new Set(
			[...FIELDS, 'type']
				.map((field) => this.errors().get(field + this.errorSuffix()))
				.filter((reason) => reason !== undefined),
		),
	]);

	protected change(field: keyof TypeNames, event: Event): void {
		const { namePl, nameEn } = this.names();

		this.names.set({ namePl, nameEn, [field]: textOf(event) });
	}
}
