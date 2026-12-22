import { ChangeDetectionStrategy, Component } from '@angular/core';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCalendarDays } from '@fortawesome/free-solid-svg-icons';

/** The button next to a date field that opens its calendar. */
@Component({
	selector: 'button[appCalendarToggle]',
	template: '<fa-icon class="fs-5" [icon]="faCalendarDays" />',
	host: { class: 'btn btn-outline-grey calendar' },
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [FaIconComponent],
})
export class CalendarToggleComponent {
	protected readonly faCalendarDays = faCalendarDays;
}
