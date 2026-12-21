import { DatePipe } from '@angular/common';
import { AfterViewInit, Component, inject } from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faUserGroup, faCalendar, faClock } from '@fortawesome/free-solid-svg-icons';
import { NgbCalendar, NgbDatepicker } from '@ng-bootstrap/ng-bootstrap';

import { AvailableHour } from '../../../model/reservation/available-hours';
import { DateReservationStore } from './date-reservation.store';

@Component({
	selector: 'app-date-reservation',
	templateUrl: './date-reservation.component.html',
	styleUrls: ['./date-reservation.component.scss'],
	providers: [DateReservationStore],
	imports: [FaIconComponent, ReactiveFormsModule, FormsModule, NgbDatepicker, DatePipe],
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
	protected guestsNumberArray = Array.from({ length: 8 }, (_, i) => i + 1);
	protected guestsGroupNumberArray = Array.from({ length: 20 }, (_, i) => i + 10);

	public ngAfterViewInit(): void {
		this.route.fragment.subscribe((fragment) => {
			const element = document.querySelector('#' + fragment);

			if (element) {
				element.scrollIntoView();
			}
		});
	}

	protected hourClick(hour: AvailableHour): void {
		this.store.chooseHour(hour);
		void this.router.navigate(['/reservation/customer'], { fragment: 'customerForm' });
	}
}
