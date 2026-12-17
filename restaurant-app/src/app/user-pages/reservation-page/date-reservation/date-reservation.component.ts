import { DatePipe } from '@angular/common';
import { AfterViewInit, Component, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faUserGroup, faCalendar, faClock } from '@fortawesome/free-solid-svg-icons';
import { NgbCalendar, NgbDate, NgbDateStruct, NgbDatepicker } from '@ng-bootstrap/ng-bootstrap';

import { AvailableHour } from 'src/app/model/reservation/available-hours';
import { ReservationService } from 'src/app/service/reservation.service';

import { DateUtility } from '../../../utility/date-utility';

@Component({
	selector: 'app-date-reservation',
	templateUrl: './date-reservation.component.html',
	styleUrls: ['./date-reservation.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [FaIconComponent, ReactiveFormsModule, FormsModule, NgbDatepicker, DatePipe],
})
export class DateReservationComponent implements OnInit, AfterViewInit {
	private calendar = inject(NgbCalendar);
	private router = inject(Router);
	private reservationService = inject(ReservationService);
	private route = inject(ActivatedRoute);

	faUserGroup = faUserGroup;
	faCalendar = faCalendar;
	faClock = faClock;
	selectedDate!: Date;
	today = this.calendar.getNext(this.calendar.getToday());
	selectedDay!: NgbDate;
	selectedGuestsNumber?: number;
	selectedGroupGuests?: number;
	guestsNumberArray = Array.from({ length: 8 }, (_, i) => i + 1);
	guestsGroupNumberArray = Array.from({ length: 20 }, (_, i) => i + 10);
	availableHours!: AvailableHour[];

	ngOnInit(): void {
		const peopleNr = sessionStorage.getItem('peopleNr');

		if (peopleNr) {
			const number = parseInt(peopleNr);

			if (number > 10) {
				this.selectedGroupGuests = number;
			} else {
				this.selectedGuestsNumber = number;
			}
		}

		const date = sessionStorage.getItem('date');

		if (date) {
			this.selectedDate = new Date(date);
			this.selectedDay = new NgbDate(
				this.selectedDate.getFullYear(),
				this.selectedDate.getMonth() + 1,
				this.selectedDate.getDate(),
			);
		}
	}

	ngAfterViewInit() {
		this.route.fragment.subscribe((fragment) => {
			const element = document.querySelector('#' + fragment);

			if (element) {
				element.scrollIntoView();
			}
		});
	}

	selectButton(number: number) {
		this.selectedGuestsNumber = number;
		this.selectedGroupGuests = undefined;
	}

	onGroupChange() {
		this.selectedGuestsNumber = undefined;
	}

	onDateSelect($event: NgbDateStruct) {
		const people = this.getPeopleNr();

		if (people === undefined) {
			return;
		}

		this.selectedDate = new Date($event.year, $event.month - 1, $event.day, 14, 0);
		this.reservationService
			.getAvailableHours(this.selectedDate, people, sessionStorage.getItem('restaurantId'))
			.subscribe(
				(data) => {
					this.availableHours = data;
					this.availableHours.forEach((el) => (el.hour = new Date(el.hour)));
				},
				(error) => {
					console.error(error);
				},
			);
	}

	getPeopleNr() {
		if (this.selectedGuestsNumber) {
			return this.selectedGuestsNumber;
		} else {
			return this.selectedGroupGuests;
		}
	}

	hourClick(hour: AvailableHour) {
		this.selectedDate.setHours(hour.hour.getHours(), hour.hour.getMinutes());
		sessionStorage.setItem('peopleNr', String(this.getPeopleNr()));
		sessionStorage.setItem('date', new Date(DateUtility.getUtcDAte(this.selectedDate)).toISOString());
		sessionStorage.setItem('tables', JSON.stringify(hour.tables));
		this.router.navigate(['/reservation/customer'], { fragment: 'customerForm' });
	}
}
