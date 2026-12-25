import { AfterViewInit, Component, inject, linkedSignal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faUserGroup, faCalendar, faClock } from '@fortawesome/free-solid-svg-icons';
import { NgbCalendar, NgbDatepicker, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { textOf } from '../../../forms/filters';
import { AvailableHour } from '../../../model/reservation/available-hours';
import { LocalDatePipe } from '../../../pipe/local-date.pipe';
import { DateReservationStore, LARGEST_BUTTON_PARTY } from './date-reservation.store';

const LARGEST_GROUP = 29;

@Component({
	selector: 'app-date-reservation',
	templateUrl: './date-reservation.component.html',
	providers: [DateReservationStore],
	imports: [LocalDatePipe, TranslatePipe, FaIconComponent, FormField, NgbDatepicker],
})
export class DateReservationComponent implements AfterViewInit {
	protected readonly store = inject(DateReservationStore);
	private calendar = inject(NgbCalendar);
	private router = inject(Router);
	private route = inject(ActivatedRoute);

	protected faUserGroup = faUserGroup;
	protected faCalendar = faCalendar;
	protected faClock = faClock;
	protected today = this.calendar.getNext(this.calendar.getToday());
	/** The month the calendar opens on when no day is picked yet, as ng-bootstrap does without a start date. */
	protected calendarToday = this.calendar.getToday();
	/** The chosen day, which the calendar shows; a pick goes to the store through `dateSelect`. */
	protected readonly chosenDay = form(
		linkedSignal((): NgbDateStruct | null => {
			const day = this.store.day();

			return day ? { year: day.year, month: day.month, day: day.day } : null;
		}),
	);
	protected guestsNumberArray = Array.from({ length: LARGEST_BUTTON_PARTY }, (_, i) => i + 1);
	protected guestsGroupNumberArray = Array.from(
		{ length: LARGEST_GROUP - LARGEST_BUTTON_PARTY },
		(_, i) => LARGEST_BUTTON_PARTY + 1 + i,
	);

	public ngAfterViewInit(): void {
		this.route.fragment.subscribe((fragment) => {
			const element = document.querySelector('#' + fragment);

			if (element) {
				element.scrollIntoView();
			}
		});
	}

	/** The group size chosen in the list; null for its empty choice. */
	protected groupOf(event: Event): number | null {
		const value = textOf(event);

		return value === '' ? null : Number(value);
	}

	protected hourClick(hour: AvailableHour): void {
		this.store.chooseHour(hour);
		void this.router.navigate(['/reservation/customer'], { fragment: 'customerForm' });
	}
}
