import { CurrencyPipe } from '@angular/common';
import { Component, input } from '@angular/core';

import { TranslatePipe } from '@ngx-translate/core';

import { Dish } from '../../../model/dish/dish';

@Component({
	selector: 'app-dish-list',
	templateUrl: './dish-list.component.html',
	styleUrls: ['./dish-list.component.scss'],
	imports: [TranslatePipe, CurrencyPipe],
})
export class DishListComponent {
	public readonly dishes = input.required<Dish[]>();
	public readonly showBest = input.required<boolean>();
}
