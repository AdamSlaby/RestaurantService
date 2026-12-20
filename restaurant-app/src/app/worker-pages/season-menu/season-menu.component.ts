import { Component, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faMinus, faPlus } from '@fortawesome/free-solid-svg-icons';
import {
	NgbAccordionBody,
	NgbAccordionButton,
	NgbAccordionCollapse,
	NgbAccordionDirective,
	NgbAccordionHeader,
	NgbAccordionItem,
	NgbAccordionToggle,
	NgbCollapse,
} from '@ng-bootstrap/ng-bootstrap';

import { Type } from '../../model/meal/type';
import { MenuView } from '../../model/menu-view';
import { SeasonMenuStore } from './season-menu.store';

/** One season's menu: an accordion of the meal types with their meals, and a field to add a meal to each type. */
@Component({
	selector: 'app-season-menu',
	templateUrl: './season-menu.component.html',
	styleUrls: ['./season-menu.component.scss'],
	providers: [SeasonMenuStore],
	imports: [
		FormsModule,
		FaIconComponent,
		NgbAccordionDirective,
		NgbAccordionItem,
		NgbAccordionHeader,
		NgbAccordionToggle,
		NgbAccordionButton,
		NgbCollapse,
		NgbAccordionCollapse,
		NgbAccordionBody,
	],
})
export class SeasonMenuComponent {
	protected readonly store = inject(SeasonMenuStore);

	readonly heading = input.required<string>();
	readonly menu = input.required<MenuView | undefined>();
	readonly types = input.required<Type[] | undefined>();
	/** Whether the first type starts open (the winter menu's does). */
	readonly firstOpen = input(false);
	/** After a meal was added, so the page loads the menus again. */
	readonly changed = output<void>();
	/** After a meal was taken off the menu, so the page drops it from the menu it shows. */
	readonly removed = output<{ type: string; mealId: number }>();

	faPlus = faPlus;
	faMinus = faMinus;
	/** What is typed into each type's field, by type. */
	dishes: Record<string, string> = {};

	async removeMealFromMenu(type: string, mealId: number): Promise<void> {
		const menu = this.menu();

		if (menu && (await this.store.remove(menu.id, type, mealId))) {
			this.removed.emit({ type, mealId });
		}
	}

	async addMealToMenu(type: string): Promise<void> {
		const menu = this.menu();

		if (menu && (await this.store.add(menu.id, type, this.dishes[type]))) {
			this.changed.emit();
		}
	}
}
