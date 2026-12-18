import { ChangeDetectorRef, Component, OnInit, ChangeDetectionStrategy, inject, viewChild } from '@angular/core';
import { UntypedFormBuilder, NgForm, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faInfo, faMinus, faPenToSquare, faPlus } from '@fortawesome/free-solid-svg-icons';
import { NgbTimeAdapter, NgbTimepicker } from '@ng-bootstrap/ng-bootstrap';

import { NgbTimeDateAdapter } from '../../adapter/timepicker-adapter';
import { RegexPattern } from '../../model/regex-pattern';
import { Restaurant, RestaurantOpeningHour } from '../../model/restaurant/restaurant';
import { Table } from '../../model/table';
import { DayPipe } from '../../pipe/day.pipe';
import { RestaurantService } from '../../service/restaurant.service';
import { SessionService } from '../../service/session.service';
import { DateUtility } from '../../utility/date-utility';
import { ErrorUtility } from '../../utility/error-utility';

@Component({
	selector: 'app-restaurant',
	templateUrl: './restaurant.component.html',
	styleUrls: ['./restaurant.component.scss'],
	providers: [{ provide: NgbTimeAdapter, useClass: NgbTimeDateAdapter }],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [FaIconComponent, ReactiveFormsModule, NgbTimepicker, FormsModule, DayPipe],
})
export class RestaurantComponent implements OnInit {
	private session = inject(SessionService);
	private fb = inject(UntypedFormBuilder);
	private cd = inject(ChangeDetectorRef);
	private restaurantService = inject(RestaurantService);

	readonly form = viewChild.required<NgForm>('form');
	faInfo = faInfo;
	faMinus = faMinus;
	faPlus = faPlus;
	faPenToSquare = faPenToSquare;
	restaurantInfo!: Restaurant;
	isSuccessful = false;
	loading!: boolean;
	seatsAmount: number | null = null;
	newRestaurant = false;
	tables!: Table[];
	openingHours!: RestaurantOpeningHour[];
	restaurantChosen = this.session.chosenRestaurant() !== null;
	errors: Map<string, string> = new Map<string, string>();
	restaurantForm = this.fb.group({
		email: [null, [Validators.required, Validators.email]],
		phoneNr: [null, [Validators.required, Validators.pattern(RegexPattern.PHONE)]],
		deliveryFee: [null, [Validators.required, Validators.min(0)]],
		minimalDeliveryPrice: [null, [Validators.required, Validators.min(0)]],
		city: [null, [Validators.required, Validators.pattern(RegexPattern.CITY)]],
		street: [null, [Validators.required, Validators.pattern(RegexPattern.STREET)]],
		houseNr: [null, [Validators.required, Validators.pattern(RegexPattern.HOUSE_NR)]],
		flatNr: [null, [Validators.required, Validators.pattern(RegexPattern.FLAT_NR)]],
		postcode: [null, [Validators.required, Validators.pattern(RegexPattern.POSTCODE)]],
	});

	ngOnInit(): void {
		const restaurantId = this.session.chosenRestaurant();

		if (restaurantId === null) {
			return;
		}

		this.loading = true;
		this.restaurantService.getRestaurant(restaurantId).subscribe(
			(data) => {
				this.restaurantInfo = data;
				this.restaurantInfo.openingHours.forEach((el) => {
					el.fromHour = el.fromHour && DateUtility.parseAsUtc(el.fromHour);
					el.toHour = el.toHour && DateUtility.parseAsUtc(el.toHour);
				});
				this.loading = false;
				this.updateRestaurantFormValues();
			},
			(error) => {
				console.error(error);
				this.loading = false;
			},
		);
	}

	get f() {
		return this.restaurantForm.controls;
	}

	getInvalidControl() {
		const controls = this.f;

		for (const name in controls) {
			if (controls[name].invalid) {
				console.log(controls[name]);
			}
		}

		return true;
	}

	updateRestaurantFormValues() {
		this.restaurantForm.patchValue({
			email: this.restaurantInfo.email,
			phoneNr: this.restaurantInfo.phoneNr,
			deliveryFee: this.restaurantInfo.deliveryFee,
			minimalDeliveryPrice: this.restaurantInfo.minimalDeliveryPrice,
			city: this.restaurantInfo.address.city,
			street: this.restaurantInfo.address.street,
			houseNr: this.restaurantInfo.address.houseNr,
			flatNr: this.restaurantInfo.address.flatNr,
			postcode: this.restaurantInfo.address.postcode,
		});
		this.tables = this.restaurantInfo.tables;
		this.openingHours = this.restaurantInfo.openingHours;
	}

	onRestaurantFormSubmit() {
		this.errors.clear();

		const restaurant: Restaurant = {
			restaurantId: this.newRestaurant ? null : this.restaurantInfo.restaurantId,
			email: this.restaurantForm.get('email')?.value,
			phoneNr: this.restaurantForm.get('phoneNr')?.value,
			deliveryFee: this.restaurantForm.get('deliveryFee')?.value,
			minimalDeliveryPrice: this.restaurantForm.get('minimalDeliveryPrice')?.value,
			address: {
				city: this.restaurantForm.get('city')?.value,
				street: this.restaurantForm.get('street')?.value,
				houseNr: this.restaurantForm.get('houseNr')?.value,
				flatNr: this.restaurantForm.get('flatNr')?.value,
				postcode: this.restaurantForm.get('postcode')?.value,
			},
			openingHours: this.openingHours,
			tables: this.tables,
		};

		this.loading = true;

		if (this.newRestaurant) {
			this.restaurantService.addRestaurant(restaurant).subscribe(
				() => {
					this.loading = false;
					this.startNewRestaurantForm();
					this.isSuccessful = true;
					this.restaurantService.restaurantsChanged.next();
				},
				(error) => {
					this.errors = ErrorUtility.fieldErrors(error);
					this.restaurantForm.markAsPristine();
					this.loading = false;
					this.isSuccessful = false;
					console.error(error);
				},
			);
		} else {
			this.restaurantService.updateRestaurant(restaurant, this.getRestaurantId()).subscribe(
				() => {
					this.loading = false;
					this.isSuccessful = true;
				},
				(error) => {
					this.errors = ErrorUtility.fieldErrors(error);
					this.restaurantForm.markAsPristine();
					this.loading = false;
					this.isSuccessful = false;
					console.error(error);
				},
			);
		}
	}

	removeTable(index: number) {
		const restaurantId = this.getRestaurantId();

		this.restaurantService.removeRestaurantTable(restaurantId, this.tables[index].id).subscribe(
			() => {
				this.tables.splice(index, 1);
			},
			(error) => {
				console.error(error);
			},
		);
	}

	addTable() {
		this.restaurantService.getTable(this.seatsAmount, this.getRestaurantId()).subscribe(
			(data) => {
				this.tables.push(data);
				this.seatsAmount = null;
			},
			(error) => {
				console.error(error);
			},
		);
	}

	addNewRestaurant() {
		this.newRestaurant = true;
		this.isSuccessful = false;
		this.errors.clear();
		this.startNewRestaurantForm();
	}

	private startNewRestaurantForm() {
		this.tables = [];
		this.openingHours = [1, 2, 3, 4, 5, 6, 7].map((day): RestaurantOpeningHour => ({
			hourId: null,
			weekDayNr: day,
			fromHour: null,
			toHour: null,
		}));
		this.form()?.resetForm();
		this.restaurantForm.reset();
	}

	editRestaurantData() {
		this.newRestaurant = false;
		this.updateRestaurantFormValues();
	}

	isErrorsContainsOpeningHour(index: number): boolean {
		return Array.from(this.errors.keys()).some((key) => key.startsWith('openingHours[' + index + ']'));
	}

	getRestaurantId(): string | null {
		if (!this.newRestaurant) {
			return this.session.chosenRestaurant();
		} else {
			return '-1';
		}
	}
}
