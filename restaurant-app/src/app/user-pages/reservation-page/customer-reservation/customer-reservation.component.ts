import { NgClass, DatePipe } from '@angular/common';
import { AfterViewInit, Component, OnInit, ViewChild, ChangeDetectionStrategy, inject } from '@angular/core';
import { UntypedFormBuilder, FormGroupDirective, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faUserGroup, faCalendar, faClock } from '@fortawesome/free-solid-svg-icons';

import { ReservationService } from 'src/app/service/reservation.service';

import { RegexPattern } from '../../../model/regex-pattern';
import { Reservation } from '../../../model/reservation/reservation';

@Component({
	selector: 'app-customer-reservation',
	templateUrl: './customer-reservation.component.html',
	styleUrls: ['./customer-reservation.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [FaIconComponent, ReactiveFormsModule, NgClass, RouterLink, DatePipe],
})
export class CustomerReservationComponent implements OnInit, AfterViewInit {
	private route = inject(ActivatedRoute);
	private fb = inject(UntypedFormBuilder);
	private reservationService = inject(ReservationService);

	loading = false;
	faUserGroup = faUserGroup;
	faCalendar = faCalendar;
	faClock = faClock;
	isSuccessful = false;
	errors: Map<string, string> = new Map<string, string>();
	@ViewChild(FormGroupDirective) formDirective!: FormGroupDirective;
	customerForm = this.fb.group({
		firstName: ['', [Validators.required, Validators.pattern(RegexPattern.NAME)]],
		surname: ['', [Validators.required, Validators.pattern(RegexPattern.SURNAME)]],
		email: ['', [Validators.required, Validators.email]],
		phoneNumber: ['', [Validators.required, Validators.pattern(RegexPattern.PHONE)]],
	});

	ngOnInit(): void {
		console.log(this.getTables());
	}

	ngAfterViewInit() {
		this.route.fragment.subscribe((fragment) => {
			const element = document.querySelector('#' + fragment);

			if (element) {
				element.scrollIntoView();
			}
		});
	}

	get f() {
		return this.customerForm.controls;
	}

	getPeopleNr() {
		const peopleNr = sessionStorage.getItem('peopleNr');

		return peopleNr ? peopleNr : '0';
	}

	getDate(): string {
		const date = sessionStorage.getItem('date');

		return date ? date : new Date().toUTCString();
	}

	getTables(): number[] {
		const tables = sessionStorage.getItem('tables');

		if (tables) {
			return JSON.parse(tables);
		}

		return [];
	}

	onSubmit() {
		this.errors.clear();

		const reservation: Reservation = {
			restaurantId: sessionStorage.getItem('restaurantId'),
			name: this.customerForm.get('firstName')?.value,
			surname: this.customerForm.get('surname')?.value,
			email: this.customerForm.get('email')?.value,
			phoneNr: this.customerForm.get('phoneNumber')?.value.replaceAll(' ', ''),
			fromHour: new Date(this.getDate()),
			peopleNr: Number.parseInt(this.getPeopleNr()),
			tableIds: this.getTables(),
		};

		this.loading = true;
		this.reservationService.addReservation(reservation).subscribe(
			() => {
				this.loading = false;
				this.isSuccessful = true;
				this.formDirective.resetForm({ firstName: '', surname: '', email: '', phoneNumber: '' });
			},
			(error) => {
				this.errors = new Map(
					Object.entries(error.error as Record<string, string>).map(([field, message]) => [
						field === 'phoneNr' ? 'phoneNumber' : field,
						message,
					]),
				);
				this.customerForm.markAsPristine();
				this.loading = false;
				this.isSuccessful = false;
				console.error(error);
			},
		);
	}
}
