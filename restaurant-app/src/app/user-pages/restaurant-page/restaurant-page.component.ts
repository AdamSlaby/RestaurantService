import { Component, effect, inject, untracked } from '@angular/core';
import { Router } from '@angular/router';

import { TranslatePipe } from '@ngx-translate/core';

import { RestaurantShortInfo } from '../../model/restaurant/restaurant-short-info';
import { RestaurantPageStore } from './restaurant-page.store';

@Component({
	selector: 'app-restaurant',
	templateUrl: './restaurant-page.component.html',
	providers: [RestaurantPageStore],
	imports: [TranslatePipe],
})
export class RestaurantPageComponent {
	protected readonly store = inject(RestaurantPageStore);
	private router = inject(Router);

	constructor() {
		this.chooseTheOnlyRestaurant();
	}

	protected chooseRestaurant(restaurant: RestaurantShortInfo): void {
		this.store.choose(restaurant);
		void this.router.navigateByUrl('/main-site');
	}

	private chooseTheOnlyRestaurant(): void {
		effect(() => {
			const restaurants = this.store.restaurants();

			if (restaurants.length === 1) {
				untracked(() => this.chooseRestaurant(restaurants[0]));
			}
		});
	}
}
