import { NgFor, NgIf, CurrencyPipe } from '@angular/common';
import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

import { Dish } from '../../../model/dish/dish';

@Component({
	selector: 'app-dish-list',
	templateUrl: './dish-list.component.html',
	styleUrls: ['./dish-list.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [NgFor, NgIf, CurrencyPipe],
})
export class DishListComponent {
	@Input() dishes!: Dish[];
	@Input() showBest!: boolean;
}
