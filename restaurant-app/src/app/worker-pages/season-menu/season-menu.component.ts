import { Component, inject, input, output } from '@angular/core';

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
import { TranslatePipe } from '@ngx-translate/core';

import { textOf } from '../../forms/filters';
import { MessageTextPipe } from '../../i18n/message-text.pipe';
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
		MessageTextPipe,
		TranslatePipe,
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

	public readonly heading = input.required<string>();
	public readonly menu = input.required<MenuView | undefined>();
	public readonly types = input.required<Type[] | undefined>();
	/** Whether the first type starts open (the winter menu's does). */
	public readonly firstOpen = input(false);
	/** After a meal was added, so the page loads the menus again. */
	public readonly changed = output<void>();
	/** After a meal was taken off the menu, so the page drops it from the menu it shows. */
	public readonly removed = output<{ type: string; mealId: number }>();

	protected faPlus = faPlus;
	protected faMinus = faMinus;
	/** What is typed into each type's field, by type. */
	protected dishes: Record<string, string> = {};
	protected readonly textOf = textOf;

	protected async removeMealFromMenu(type: string, mealId: number): Promise<void> {
		const menu = this.menu();

		if (menu && (await this.store.remove(menu.id, type, mealId))) {
			this.removed.emit({ type, mealId });
		}
	}

	protected async addMealToMenu(type: string): Promise<void> {
		const menu = this.menu();

		if (menu && (await this.store.add(menu.id, type, this.dishes[type]))) {
			this.changed.emit();
		}
	}
}
