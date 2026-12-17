import { NgIf, NgFor, DatePipe } from '@angular/common';
import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCity, faEnvelope, faLocationDot, faPhone } from '@fortawesome/free-solid-svg-icons';

import { RestaurantInfo } from '../../../model/restaurant/restaurant-info';
import { DayPipe } from '../../../pipe/day.pipe';
import { PhonePipe } from '../../../pipe/phone.pipe';
import { RestaurantService } from '../../../service/restaurant.service';

@Component({
	selector: 'app-footer',
	templateUrl: './footer.component.html',
	styleUrls: ['./footer.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [NgIf, NgFor, FaIconComponent, DatePipe, PhonePipe, DayPipe],
})
export class FooterComponent implements OnInit {
	faPhone = faPhone;
	faEnvelope = faEnvelope;
	faLocationDot = faLocationDot;
	faCity = faCity;
	restaurantInfo!: RestaurantInfo;
	constructor(private restaurantService: RestaurantService) {}

	ngOnInit(): void {
		const restaurantId = sessionStorage.getItem('restaurantId');

		this.restaurantService.getRestaurantInfo(restaurantId).subscribe(
			(data) => {
				this.restaurantInfo = data;
				this.restaurantInfo.openingHours.forEach((el) => {
					el.fromHour = new Date(el.fromHour);
					el.toHour = new Date(el.toHour);
				});
			},
			(error) => {
				console.error(error);
			},
		);
	}
}
