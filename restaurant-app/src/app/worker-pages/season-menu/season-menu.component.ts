import { Component, ChangeDetectionStrategy, inject, input, output } from '@angular/core';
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

import { MealMenu } from '../../model/meal/meal-menu';
import { Type } from '../../model/meal/type';
import { MenuView } from '../../model/menu-view';
import { MenuService } from '../../service/menu.service';
import { ErrorUtility } from '../../utility/error-utility';

/** One season's menu: an accordion of the meal types with their meals, and a field to add a meal to each type. */
@Component({
	selector: 'app-season-menu',
	templateUrl: './season-menu.component.html',
	styleUrls: ['./season-menu.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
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
	private menuService = inject(MenuService);

	readonly heading = input.required<string>();
	readonly menu = input.required<MenuView | undefined>();
	readonly types = input.required<Type[] | undefined>();
	/** Whether the first type starts open (the winter menu's does). */
	readonly firstOpen = input(false);
	/** After a meal was added, so the page loads the menus again. */
	readonly changed = output<void>();

	faPlus = faPlus;
	faMinus = faMinus;
	dishes: Record<string, string> = {};
	menuErrors: Record<string, string> = {};

	removeMealFromMenu(type: string, id: number) {
		const menu = this.menu();

		if (!menu) {
			return;
		}

		delete this.menuErrors[type];
		this.menuService.removeMealFromMenu(menu.id, id).subscribe(
			() => {
				const mealArr = menu.mealMap.get(type);

				if (mealArr) {
					const index = mealArr.findIndex((el) => el.id === id);

					mealArr.splice(index, 1);
				}
			},
			(error) => {
				if (ErrorUtility.isRejection(error)) {
					this.menuErrors[type] = ErrorUtility.reason(error, 'Nie udało się usunąć posiłku z menu.');
				}
			},
		);
	}

	addMealToMenu(type: string) {
		const menu = this.menu();

		if (!menu) {
			return;
		}

		delete this.menuErrors[type];

		const mealMenu: MealMenu = {
			meal: this.dishes[type],
			menuId: menu.id,
		};

		this.menuService.addMealToMenu(mealMenu).subscribe(
			() => {
				this.changed.emit();
			},
			(error) => {
				if (ErrorUtility.isRejection(error)) {
					this.menuErrors[type] = ErrorUtility.reason(error, 'Nie udało się dodać posiłku do menu.');
				}
			},
		);
	}
}
