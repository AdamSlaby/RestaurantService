import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal, viewChildren, TemplateRef } from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faEye, faPenToSquare, faPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { NgbModal, NgbPagination, NgbTooltip, NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import { NgbdSortableHeaderDirective } from '../../directive/ngbd-sortable-header.directive';
import { Type } from '../../model/meal/type';
import { Season } from '../../model/season';
import { SortDirection } from '../../model/sort-direction';
import { SortEvent } from '../../model/sort-event';
import { MealFormComponent } from '../meal-form/meal-form.component';
import { SeasonMenuComponent } from '../season-menu/season-menu.component';
import { MenuPageStore } from './menu-page.store';

@Component({
	selector: 'app-menu-page',
	templateUrl: './menu-page.component.html',
	styleUrls: ['./menu-page.component.scss'],
	providers: [MenuPageStore],
	imports: [
		ReactiveFormsModule,
		FormsModule,
		FaIconComponent,
		NgbdSortableHeaderDirective,
		NgbTooltip,
		NgbPagination,
		CurrencyPipe,
		SeasonMenuComponent,
		MealFormComponent,
	],
})
export class MenuPageComponent {
	protected readonly store = inject(MenuPageStore);
	private modalService = inject(NgbModal);

	readonly headers = viewChildren(NgbdSortableHeaderDirective);
	faPlus = faPlus;
	faEye = faEye;
	faPenToSquare = faPenToSquare;
	faXmark = faXmark;
	season = Season;
	chosenMeal?: string | null;
	chosenType: number | null = null;
	selectedMealId!: number;
	typeName!: string;
	chosenMealId!: number;
	/** The type names as typed in the type dialog, by type id, until they are saved. */
	readonly typeDrafts = signal<ReadonlyMap<number, string>>(new Map());

	open(content: TemplateRef<unknown>) {
		this.modalService.open(content, {});
	}

	filterMeals() {
		this.store.search({ mealName: this.chosenMeal, typeId: this.chosenType });
	}

	resetFilters() {
		this.chosenType = null;
		this.chosenMeal = null;
		this.headers().forEach((header) => (header.direction = SortDirection.EMPTY));
		this.store.reset();
	}

	addMeal(modal: TemplateRef<unknown>) {
		this.chosenMealId = -1;
		this.store.newMeal();
		this.open(modal);
	}

	addMealType(modal: TemplateRef<unknown>) {
		this.typeDrafts.set(new Map());
		this.open(modal);
	}

	onSort($event: SortEvent) {
		this.headers()
			.filter((header) => header.sortable() !== $event.column)
			.forEach((header) => (header.direction = SortDirection.EMPTY));
		this.store.sortBy($event);
	}

	async editMeal(id: number, modal: TemplateRef<unknown>): Promise<void> {
		this.chosenMealId = id;

		if (await this.store.openMeal(id)) {
			this.open(modal);
		}
	}

	async removeMeal(modal: NgbActiveModal): Promise<void> {
		if (await this.store.remove(this.selectedMealId)) {
			modal.close();
		}
	}

	openRemoveModal(id: number, removeMealForm: TemplateRef<unknown>) {
		this.selectedMealId = id;
		this.store.clearRemoveError();
		this.open(removeMealForm);
	}

	typeDraft(type: Type): string {
		return this.typeDrafts().get(type.id) ?? type.name;
	}

	draftTypeName(type: Type, name: string) {
		this.typeDrafts.update((drafts) => new Map(drafts).set(type.id, name));
	}

	addType() {
		void this.store.addType(this.typeName);
	}

	editType(type: Type, row: number) {
		void this.store.renameType({ ...type, name: this.typeDraft(type) }, row);
	}
}
