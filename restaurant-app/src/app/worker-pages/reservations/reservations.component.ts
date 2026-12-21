import { DatePipe } from '@angular/common';
import { Component, inject, TemplateRef } from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark, faEye, faPenToSquare, faSearch } from '@fortawesome/free-solid-svg-icons';
import { NgbDateAdapter, NgbModal, NgbInputDatepicker, NgbTooltip, NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import { NgbDateToDateAdapter } from '../../adapter/datepicker-date-adapter';
import { PhonePipe } from '../../pipe/phone.pipe';
import { ReservationsStore } from './reservations.store';

@Component({
	selector: 'app-reservations',
	templateUrl: './reservations.component.html',
	styleUrls: ['./reservations.component.scss'],
	providers: [ReservationsStore, { provide: NgbDateAdapter, useClass: NgbDateToDateAdapter }],
	imports: [NgbInputDatepicker, ReactiveFormsModule, FormsModule, FaIconComponent, NgbTooltip, DatePipe, PhonePipe],
})
export class ReservationsComponent {
	protected readonly store = inject(ReservationsStore);
	private modalService = inject(NgbModal);

	protected faXmark = faXmark;
	protected faEye = faEye;
	private faPenToSquare = faPenToSquare;
	protected faSearch = faSearch;
	protected now = new Date();
	protected reservationToRemove: number | null = null;

	protected dayChanged(day: unknown): void {
		if (day instanceof Date) {
			this.store.chooseDay(day);
		}
	}

	protected async viewReservation(id: number, reservationView: TemplateRef<unknown>): Promise<void> {
		if (await this.store.openDetails(id)) {
			this.open(reservationView, 'reservation-details-title');
		}
	}

	protected openRemoveReservationModal(id: number, modal: TemplateRef<unknown>): void {
		this.reservationToRemove = id;
		this.store.clearRemovalError();
		this.open(modal, 'modal-basic-title');
	}

	protected async removeReservation(modal: NgbActiveModal): Promise<void> {
		const id = this.reservationToRemove;

		if (id !== null && (await this.store.remove(id))) {
			this.reservationToRemove = null;
			modal.close();
		}
	}

	private open(content: TemplateRef<unknown>, titleId: string): void {
		this.modalService.open(content, { ariaLabelledBy: titleId });
	}
}
