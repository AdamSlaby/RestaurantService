import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';

import { MealService } from 'src/app/service/meal.service';

import { Dish } from '../../model/dish/dish';
import { FooterComponent } from '../common/footer/footer.component';
import { HeaderComponent } from '../common/header/header.component';
import { TopicImageComponent } from '../common/topic-image/topic-image.component';
import { DishListComponent } from '../menu-page/dish-list/dish-list.component';

@Component({
	selector: 'app-dashboard',
	templateUrl: './main-page.component.html',
	styleUrls: ['./main-page.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [HeaderComponent, TopicImageComponent, RouterLink, DishListComponent, FooterComponent],
})
export class MainPageComponent implements OnInit {
	welcomeImg = 'assets/restaurant.jpg';
	menuImg = 'assets/menu.jpg';
	tableImg = 'assets/table.jpg';
	bestDishes!: Dish[];
	constructor(private mealService: MealService) {}

	ngOnInit(): void {
		this.mealService.getBestMeals().subscribe(
			(data) => {
				this.bestDishes = data;
			},
			(error) => {
				console.error(error);
			},
		);
	}
}
