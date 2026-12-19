import { CurrencyPipe } from '@angular/common';
import { Component, input } from '@angular/core';

import { Dish } from '../../../model/dish/dish';

@Component({
	selector: 'app-dish-list',
	templateUrl: './dish-list.component.html',
	styleUrls: ['./dish-list.component.scss'],
	imports: [CurrencyPipe],
})
export class DishListComponent {
	readonly dishes = input.required<Dish[]>();
	readonly showBest = input.required<boolean>();
}
