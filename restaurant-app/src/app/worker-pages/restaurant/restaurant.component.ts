import { Component, effect, inject, signal, untracked } from '@angular/core';
import { apply, disabled, email, FieldTree, form, FormField, FormRoot, min, required } from '@angular/forms/signals';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faInfo, faMinus, faPenToSquare, faPlus } from '@fortawesome/free-solid-svg-icons';
import { NgbTimeAdapter, NgbTimepicker } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { NgbPlainTimeAdapter } from '../../adapter/timepicker-adapter';
import { BusyDirective } from '../../directive/busy.directive';
import { addressSchema } from '../../forms/address-schema';
import { numberOf } from '../../forms/filters';
import { requiredMatching } from '../../forms/rules';
import { serverErrors } from '../../forms/server-errors';
import { hasVisibleErrors } from '../../forms/visible-errors';
import { RegexPattern } from '../../model/regex-pattern';
import { Restaurant, RestaurantOpeningHour } from '../../model/restaurant/restaurant';
import { DayPipe } from '../../pipe/day.pipe';
import { FieldErrorsComponent } from '../../shared/field-errors/field-errors.component';
import { RestaurantDraft, RestaurantStore } from './restaurant.store';

/** A new restaurant's seven days, without an id and without times yet. */
function emptyWeek(): RestaurantOpeningHour[] {
	return [1, 2, 3, 4, 5, 6, 7].map((day) => ({ hourId: null, weekDayNr: day, fromHour: null, toHour: null }));
}

/** The form before a restaurant is loaded or started: no days yet. */
const NO_RESTAURANT: RestaurantDraft = {
	email: '',
	phoneNr: '',
	deliveryFee: null,
	minimalDeliveryPrice: null,
	address: { city: '', street: '', houseNr: '', flatNr: '', postcode: '' },
	openingHours: [],
};

/** The loaded restaurant as the form holds it. */
function draftOf(restaurant: Restaurant): RestaurantDraft {
	return {
		email: restaurant.email,
		phoneNr: restaurant.phoneNr,
		deliveryFee: restaurant.deliveryFee,
		minimalDeliveryPrice: restaurant.minimalDeliveryPrice,
		address: restaurant.address,
		openingHours: restaurant.openingHours,
	};
}

/** The backend's names of each day's fields (`openingHours[0].fromHour` …), with the field that shows their messages. */
function hourFields(field: FieldTree<RestaurantDraft>, days: number): Record<string, FieldTree<unknown>> {
	const entries = Array.from({ length: days }, (_day, i): [string, FieldTree<unknown>][] => {
		const day = field.openingHours[i];

		return [
			[`openingHours[${i}].fromHour`, day.fromHour],
			[`openingHours[${i}].toHour`, day.toHour],
			[`openingHours[${i}].weekDayNr`, day],
			[`openingHours[${i}].hourId`, day],
		];
	});

	return Object.fromEntries(entries.flat());
}

@Component({
	selector: 'app-restaurant',
	templateUrl: './restaurant.component.html',
	styleUrls: ['./restaurant.component.scss'],
	providers: [RestaurantStore, { provide: NgbTimeAdapter, useClass: NgbPlainTimeAdapter }],
	imports: [
		BusyDirective,
		TranslatePipe,
		FieldErrorsComponent,
		FaIconComponent,
		FormRoot,
		FormField,
		NgbTimepicker,
		DayPipe,
	],
})
export class RestaurantComponent {
	protected readonly store = inject(RestaurantStore);
	protected readonly hasVisibleErrors = hasVisibleErrors;

	protected faInfo = faInfo;
	protected faMinus = faMinus;
	protected faPlus = faPlus;
	protected faPenToSquare = faPenToSquare;
	protected seatsAmount: number | null = null;
	protected readonly numberOf = numberOf;

	private readonly restaurant = signal<RestaurantDraft>(NO_RESTAURANT);
	protected readonly restaurantForm = form(
		this.restaurant,
		(path) => {
			disabled(path, { when: () => this.store.loading() });
			required(path.email, { message: 'restaurant.page.emailField.required' });
			email(path.email, { message: 'restaurant.page.emailField.invalid' });
			requiredMatching(path.phoneNr, RegexPattern.PHONE, {
				required: 'restaurant.page.phoneNumber.required',
				invalid: 'restaurant.page.phoneNumber.invalid',
			});
			required(path.deliveryFee, { message: 'restaurant.page.deliveryFee.required' });
			min(path.deliveryFee, 0, { message: 'restaurant.page.deliveryFee.notNegative' });
			required(path.minimalDeliveryPrice, { message: 'restaurant.page.minimalDeliveryPrice.required' });
			min(path.minimalDeliveryPrice, 0, { message: 'restaurant.page.minimalDeliveryPrice.notNegative' });
			apply(path.address, addressSchema);
		},
		{
			submission: {
				action: async (field) => {
					const isNew = this.store.isNew();

					if (await this.store.save(field().value())) {
						field().reset(isNew ? { ...NO_RESTAURANT, openingHours: emptyWeek() } : undefined);

						return undefined;
					}

					return serverErrors(
						this.store.errors(),
						{
							email: field.email,
							phoneNr: field.phoneNr,
							deliveryFee: field.deliveryFee,
							minimalDeliveryPrice: field.minimalDeliveryPrice,
							'address.city': field.address.city,
							'address.street': field.address.street,
							'address.houseNr': field.address.houseNr,
							'address.flatNr': field.address.flatNr,
							'address.postcode': field.address.postcode,
							...hourFields(field, field().value().openingHours.length),
						},
						field,
					);
				},
				onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
			},
		},
	);

	constructor() {
		this.fillFormWithLoadedRestaurant();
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
		this.restaurantForm().reset({ ...NO_RESTAURANT, openingHours: emptyWeek() });
	}

	protected editRestaurantData(): void {
		this.store.editOwn();
		this.fill(this.store.restaurant());
	}

	private fill(restaurant: Restaurant | null): void {
		if (restaurant !== null) {
			this.restaurantForm().reset(draftOf(restaurant));
		}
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
