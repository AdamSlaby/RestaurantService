import { Component, inject, signal, TemplateRef, viewChildren } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faEye, faPenToSquare, faPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { NgbModal, NgbModalOptions, NgbPagination, NgbTooltip, NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { FormFieldSelectDirective } from '../../directive/form-field-select.directive';
import { withoutEmpty } from '../../forms/filters';
import { translatedText } from '../../i18n/translated-text';
import { Type, TypeNames } from '../../model/meal/type';
import { Season } from '../../model/season';
import { SortDirection } from '../../model/sort-direction';
import { SortEvent } from '../../model/sort-event';
import { MoneyPipe } from '../../pipe/money.pipe';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { SortableHeaderComponent } from '../../shared/sortable-header/sortable-header.component';
import { MealFormComponent } from '../meal-form/meal-form.component';
import { SeasonMenuComponent } from '../season-menu/season-menu.component';
import { TypeNamesComponent } from '../type-names/type-names.component';
import { MenuPageStore } from './menu-page.store';

/** The meals list's filters as typed; the name is sent only once typed. */
interface MealFilterDraft {
	mealName: string;
	typeId: number | null;
}

const NO_FILTERS: MealFilterDraft = { mealName: '', typeId: null };

@Component({
	selector: 'app-menu-page',
	templateUrl: './menu-page.component.html',
	providers: [MenuPageStore],
	imports: [
		MoneyPipe,
		TranslatePipe,
		ConfirmDialogComponent,
		FormField,
		FormsModule,
		FormFieldSelectDirective,
		FaIconComponent,
		SortableHeaderComponent,
		NgbTooltip,
		NgbPagination,
		SeasonMenuComponent,
		MealFormComponent,
		TypeNamesComponent,
	],
})
export class MenuPageComponent {
	protected readonly store = inject(MenuPageStore);
	private modalService = inject(NgbModal);

	private readonly headers = viewChildren(SortableHeaderComponent);
	protected faPlus = faPlus;
	protected faEye = faEye;
	protected faPenToSquare = faPenToSquare;
	protected faXmark = faXmark;
	protected season = Season;
	private readonly filterDraft = signal<MealFilterDraft>(NO_FILTERS);
	/** The filters as typed, applied by Szukaj. */
	protected readonly filters = form(this.filterDraft);
	protected readonly selectedMealId = signal(-1);
	protected readonly removeQuestion = translatedText('menuEditor.page.removeQuestion', () => ({
		id: this.selectedMealId(),
	}));
	/** The new type's names as typed. */
	protected readonly newType = signal<TypeNames>({ namePl: '', nameEn: '' });
	/** What the name fields of a stored and of a new type ask for, by language. */
	protected readonly typePlaceholders: Record<'name' | 'newName', TypeNames> = {
		name: { namePl: 'menuEditor.page.types.name', nameEn: 'menuEditor.page.types.nameEn' },
		newName: { namePl: 'menuEditor.page.types.newName', nameEn: 'menuEditor.page.types.newNameEn' },
	};
	protected chosenMealId = -1;
	/** The type names as typed in the type dialog, by type id, until they are saved. */
	protected readonly typeDrafts = signal<ReadonlyMap<number, TypeNames>>(new Map());

	protected filterMeals(): void {
		const { mealName, typeId } = this.filters().value();

		this.store.search({ ...withoutEmpty({ mealName }), typeId });
	}

	protected resetFilters(): void {
		this.filters().reset(NO_FILTERS);
		this.headers().forEach((header) => header.direction.set(SortDirection.EMPTY));
		this.store.reset();
	}

	protected addMeal(modal: TemplateRef<unknown>): void {
		this.chosenMealId = -1;
		this.store.newMeal();
		this.open(modal);
	}

	protected addMealType(modal: TemplateRef<unknown>): void {
		this.typeDrafts.set(new Map());
		this.open(modal, { size: 'lg' });
	}

	protected onSort($event: SortEvent): void {
		this.headers()
			.filter((header) => header.appSortable() !== $event.column)
			.forEach((header) => header.direction.set(SortDirection.EMPTY));
		this.store.sortBy($event);
	}

	protected async editMeal(id: number, modal: TemplateRef<unknown>): Promise<void> {
		this.chosenMealId = id;

		if (await this.store.openMeal(id)) {
			this.open(modal);
		}
	}

	protected async removeMeal(modal: NgbActiveModal): Promise<void> {
		if (await this.store.remove(this.selectedMealId())) {
			modal.close();
		}
	}

	protected openRemoveModal(id: number, removeMealForm: TemplateRef<unknown>): void {
		this.selectedMealId.set(id);
		this.store.clearRemoveError();
		this.open(removeMealForm);
	}

	protected draftType(type: Type, names: TypeNames): void {
		this.typeDrafts.update((drafts) => new Map(drafts).set(type.id, names));
	}

	protected addType(): void {
		void this.store.addType(this.newType());
	}

	protected editType(type: Type, row: number): void {
		const { namePl, nameEn } = this.typeDrafts().get(type.id) ?? type;

		void this.store.renameType(type.id, { namePl, nameEn }, row);
	}

	private open(content: TemplateRef<unknown>, options: NgbModalOptions = {}): void {
		this.modalService.open(content, options);
	}
}
