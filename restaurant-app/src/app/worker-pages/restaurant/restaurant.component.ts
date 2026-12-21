import { Component, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { FormBuilder, FormGroupDirective, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faInfo, faMinus, faPenToSquare, faPlus } from '@fortawesome/free-solid-svg-icons';
import { NgbTimeAdapter, NgbTimepicker } from '@ng-bootstrap/ng-bootstrap';

import { NgbTimeDateAdapter } from '../../adapter/timepicker-adapter';
import { RegexPattern } from '../../model/regex-pattern';
import { Restaurant, RestaurantOpeningHour } from '../../model/restaurant/restaurant';
import { DayPipe } from '../../pipe/day.pipe';
import { RestaurantStore } from './restaurant.store';

/** A new restaurant's seven days, without an id and without times yet. */
function emptyWeek(): RestaurantOpeningHour[] {
	return [1, 2, 3, 4, 5, 6, 7].map((day) => ({ hourId: null, weekDayNr: day, fromHour: null, toHour: null }));
}

@Component({
	selector: 'app-restaurant',
	templateUrl: './restaurant.component.html',
	styleUrls: ['./restaurant.component.scss'],
	providers: [RestaurantStore, { provide: NgbTimeAdapter, useClass: NgbTimeDateAdapter }],
	imports: [FaIconComponent, ReactiveFormsModule, NgbTimepicker, FormsModule, DayPipe],
})
export class RestaurantComponent {
	protected readonly store = inject(RestaurantStore);
	private fb = inject(FormBuilder);

	protected readonly form = viewChild<FormGroupDirective>('form');
	protected faInfo = faInfo;
	protected faMinus = faMinus;
	protected faPlus = faPlus;
	protected faPenToSquare = faPenToSquare;
	protected seatsAmount: number | null = null;
	/** The opening hours on the form, null until the restaurant is loaded or a new one is started. */
	protected readonly openingHours = signal<RestaurantOpeningHour[] | null>(null);
	protected restaurantForm = this.fb.group({
		email: this.fb.nonNullable.control('', [Validators.required, Validators.email]),
		phoneNr: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.PHONE)]),
		deliveryFee: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
		minimalDeliveryPrice: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
		city: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.CITY)]),
		street: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.STREET)]),
		houseNr: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.HOUSE_NR)]),
		flatNr: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.FLAT_NR)]),
		postcode: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.POSTCODE)]),
	});

	constructor() {
		this.fillFormWithLoadedRestaurant();
	}

	protected get f() {
		return this.restaurantForm.controls;
	}

	protected async onRestaurantFormSubmit(): Promise<void> {
		const isNew = this.store.isNew();

		if (await this.store.save(this.restaurantForm.getRawValue(), this.openingHours() ?? [])) {
			if (isNew) {
				this.emptyForm();
			}
		} else {
			this.restaurantForm.markAsPristine();
		}
	}

	protected changeHour(index: number, change: Partial<RestaurantOpeningHour>): void {
		this.openingHours.update((hours) =>
			(hours ?? []).map((hour, position) => (position === index ? { ...hour, ...change } : hour)),
		);
	}

	protected removeTable(tableId: number): void {
		void this.store.removeTable(tableId);
	}

	protected async addTable(): Promise<void> {
		if (await this.store.addTable(this.seatsAmount)) {
			this.seatsAmount = null;
		}
	}

	protected addNewRestaurant(): void {
		this.store.startNew();
		this.emptyForm();
	}

	protected editRestaurantData(): void {
		this.store.editOwn();
		this.fill(this.store.restaurant());
	}

	private emptyForm(): void {
		const directive = this.form();

		if (directive?.form) {
			directive.resetForm();
		}

		this.restaurantForm.reset();
		this.openingHours.set(emptyWeek());
	}

	private fill(restaurant: Restaurant | null): void {
		if (restaurant === null) {
			return;
		}

		this.restaurantForm.patchValue({
			email: restaurant.email,
			phoneNr: restaurant.phoneNr,
			deliveryFee: restaurant.deliveryFee,
			minimalDeliveryPrice: restaurant.minimalDeliveryPrice,
			city: restaurant.address.city,
			street: restaurant.address.street,
			houseNr: restaurant.address.houseNr,
			flatNr: restaurant.address.flatNr,
			postcode: restaurant.address.postcode,
		});
		this.openingHours.set(restaurant.openingHours);
	}

	private fillFormWithLoadedRestaurant(): void {
		effect(() => {
			const restaurant = this.store.restaurant();

			untracked(() => {
				if (!this.store.isNew()) {
					this.fill(restaurant);
				}
			});
		});
	}
}
