import { Component, effect, inject, linkedSignal, signal, TemplateRef, untracked } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark, faEye, faPenToSquare, faSearch, faCalendarXmark } from '@fortawesome/free-solid-svg-icons';
import { NgbDateAdapter, NgbModal, NgbInputDatepicker, NgbTooltip, NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { NgbPlainDateAdapter } from '../../adapter/datepicker-adapter';
import { numberOf } from '../../forms/filters';
import { translatedText } from '../../i18n/translated-text';
import { LocalDatePipe } from '../../pipe/local-date.pipe';
import { PhonePipe } from '../../pipe/phone.pipe';
import { CalendarToggleComponent } from '../../shared/calendar-toggle/calendar-toggle.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { ListStateComponent } from '../../shared/list-state/list-state.component';
import { ReservationsStore } from './reservations.store';

@Component({
	selector: 'app-reservations',
	templateUrl: './reservations.component.html',
	providers: [ReservationsStore, { provide: NgbDateAdapter, useClass: NgbPlainDateAdapter }],
	imports: [
		LocalDatePipe,
		TranslatePipe,
		ConfirmDialogComponent,
		ListStateComponent,
		CalendarToggleComponent,
		NgbInputDatepicker,
		FormField,
		FaIconComponent,
		NgbTooltip,
		PhonePipe,
	],
})
export class ReservationsComponent {
	protected readonly store = inject(ReservationsStore);
	private modalService = inject(NgbModal);

	protected faXmark = faXmark;
	protected faEye = faEye;
	private faPenToSquare = faPenToSquare;
	protected faSearch = faSearch;
	protected readonly faCalendarXmark = faCalendarXmark;
	protected readonly reservationToRemove = signal<number | null>(null);
	protected readonly removeQuestion = translatedText('reservations.page.removeQuestion', () => ({
		id: this.reservationToRemove() ?? '',
	}));
	protected readonly numberOf = numberOf;
	/** The chosen day as the store holds it; a day typed or picked goes to the store at once. */
	protected readonly day = form(linkedSignal<Temporal.PlainDate | null>(() => this.store.day()));

	constructor() {
		this.applyTheChosenDay();
	}

	protected async viewReservation(id: number, reservationView: TemplateRef<unknown>): Promise<void> {
		if (await this.store.openDetails(id)) {
			this.open(reservationView, 'reservation-details-title');
		}
	}

	protected openRemoveReservationModal(id: number, modal: TemplateRef<unknown>): void {
		this.reservationToRemove.set(id);
		this.store.clearRemovalError();
		this.open(modal, 'modal-basic-title');
	}

	protected async removeReservation(modal: NgbActiveModal): Promise<void> {
		const id = this.reservationToRemove();

		if (id !== null && (await this.store.remove(id))) {
			this.reservationToRemove.set(null);
			modal.close();
		}
	}

	private open(content: TemplateRef<unknown>, titleId: string): void {
		this.modalService.open(content, { ariaLabelledBy: titleId });
	}

	private applyTheChosenDay(): void {
		effect(() => {
			const day = this.day().value();

			untracked(() => {
				if (day instanceof Temporal.PlainDate && !day.equals(this.store.day())) {
					this.store.chooseDay(day);
				}
			});
		});
	}
}
