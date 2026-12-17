import { DatePipe } from '@angular/common';
import { Component, OnInit, ChangeDetectionStrategy, inject, TemplateRef } from '@angular/core';
import { UntypedFormBuilder, ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark, faEye, faPenToSquare, faSearch } from '@fortawesome/free-solid-svg-icons';
import { NgbDateAdapter, NgbModal, NgbInputDatepicker, NgbTooltip, NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import { ReservationService } from 'src/app/service/reservation.service';

import { NgbDateToDateAdapter } from '../../adapter/datepicker-date-adapter';
import { ReservationInfo } from '../../model/reservation/reservation-info';
import { ReservationShortInfo } from '../../model/reservation/reservation-short-info';
import { PhonePipe } from '../../pipe/phone.pipe';
import { SessionService } from '../../service/session.service';
import { DateUtility } from '../../utility/date-utility';

@Component({
	selector: 'app-reservations',
	templateUrl: './reservations.component.html',
	styleUrls: ['./reservations.component.scss'],
	providers: [{ provide: NgbDateAdapter, useClass: NgbDateToDateAdapter }],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [NgbInputDatepicker, ReactiveFormsModule, FormsModule, FaIconComponent, NgbTooltip, DatePipe, PhonePipe],
})
export class ReservationsComponent implements OnInit {
	private session = inject(SessionService);
	private modalService = inject(NgbModal);
	private fb = inject(UntypedFormBuilder);
	private reservationService = inject(ReservationService);

	selectedDate!: Date;
	restaurantChosen = this.session.chosenRestaurant() !== null;
	faXmark = faXmark;
	faEye = faEye;
	faPenToSquare = faPenToSquare;
	faSearch = faSearch;
	now = new Date();
	selectedTableId: number | null = null;
	selectedReservationId: number | null = null;
	reservationToRemove: number | null = null;
	removalError: string | null = null;
	detailsError: string | null = null;
	reservation!: ReservationInfo;
	reservationsCopy!: ReservationShortInfo[];
	reservations!: ReservationShortInfo[];

	ngOnInit(): void {
		this.selectedDate = DateUtility.utcMidnightOf(DateUtility.localDayOf(new Date()));
		this.getReservationsFromDate();
	}

	open(content: TemplateRef<unknown>, titleId: string) {
		this.modalService.open(content, { ariaLabelledBy: titleId });
	}

	dayChanged(day: unknown) {
		if (day instanceof Date) {
			this.selectedDate = day;
			this.getReservationsFromDate();
		}
	}

	getReservationsFromDate() {
		const restaurantId = this.session.chosenRestaurant();

		if (restaurantId === null) {
			return;
		}

		this.reservationService.getReservations(this.selectedDate, restaurantId).subscribe(
			(data) => {
				this.reservations = data;
				this.reservations.forEach((el) => {
					el.fromHour = new Date(el.fromHour);
					el.toHour = new Date(el.toHour);
				});
				this.applyFilters();
			},
			(error) => {
				console.error(error);
			},
		);
	}

	viewReservation(id: number, reservationView: TemplateRef<unknown>) {
		this.detailsError = null;
		this.reservationService.getReservationInfo(id).subscribe(
			(data) => {
				this.reservation = data;
				this.reservation.fromHour = new Date(this.reservation.fromHour);
				this.reservation.toHour = new Date(this.reservation.toHour);
				this.open(reservationView, 'reservation-details-title');
			},
			(error) => {
				this.detailsError = this.messageOf(error, 'Nie udało się wczytać detali rezerwacji.');
				console.error(error);
			},
		);
	}

	openRemoveReservationModal(id: number, modal: TemplateRef<unknown>) {
		this.reservationToRemove = id;
		this.removalError = null;
		this.open(modal, 'modal-basic-title');
	}

	removeReservation(modal: NgbActiveModal) {
		const id = this.reservationToRemove;

		if (id === null) {
			return;
		}

		this.reservationService.deleteReservation(id).subscribe(
			() => {
				this.reservations = this.reservations.filter((el) => el.id !== id);
				this.applyFilters();
				this.reservationToRemove = null;
				modal.close();
			},
			(error) => {
				this.removalError = this.messageOf(error, 'Nie udało się usunąć rezerwacji.');
				console.error(error);
			},
		);
	}

	filterByTableId() {
		this.selectedReservationId = null;
		this.applyFilters();
	}

	filterByReservationId() {
		this.selectedTableId = null;
		this.applyFilters();
	}

	private applyFilters() {
		const tableId = this.selectedTableId;
		const reservationId = this.selectedReservationId;

		this.reservationsCopy = this.reservations.filter(
			(el) => (!tableId || el.tableIds.includes(tableId)) && (!reservationId || el.id === reservationId),
		);
	}

	private messageOf(error: { error?: unknown }, fallback: string): string {
		const message = error.error && typeof error.error === 'object' ? Object.values(error.error)[0] : undefined;

		return typeof message === 'string' ? message : fallback;
	}
}
