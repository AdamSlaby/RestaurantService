import { NgIf, NgFor, DatePipe } from '@angular/common';
import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { UntypedFormBuilder, ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark, faEye, faPenToSquare, faSearch } from '@fortawesome/free-solid-svg-icons';
import { NgbDateAdapter, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { NgbInputDatepicker } from '@ng-bootstrap/ng-bootstrap/datepicker';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap/tooltip';

import { ReservationService } from 'src/app/service/reservation.service';

import { NgbDateToDateAdapter } from '../../adapter/datepicker-date-adapter';
import { ReservationInfo } from '../../model/reservation/reservation-info';
import { ReservationShortInfo } from '../../model/reservation/reservation-short-info';
import { PhonePipe } from '../../pipe/phone.pipe';
import { chosenRestaurantId } from '../../utility/chosen-restaurant';

@Component({
	selector: 'app-reservations',
	templateUrl: './reservations.component.html',
	styleUrls: ['./reservations.component.scss'],
	providers: [{ provide: NgbDateAdapter, useClass: NgbDateToDateAdapter }],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [
		NgIf,
		NgbInputDatepicker,
		ReactiveFormsModule,
		FormsModule,
		FaIconComponent,
		NgFor,
		NgbTooltip,
		DatePipe,
		PhonePipe,
	],
})
export class ReservationsComponent implements OnInit {
	selectedDate!: Date;
	restaurantChosen = chosenRestaurantId() !== null;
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

	constructor(
		private modalService: NgbModal,
		private fb: UntypedFormBuilder,
		private reservationService: ReservationService,
	) {}

	ngOnInit(): void {
		const today = new Date();

		this.selectedDate = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
		this.getReservationsFromDate();
	}

	open(content: any, titleId: string) {
		this.modalService.open(content, { ariaLabelledBy: titleId });
	}

	dayChanged(day: unknown) {
		if (day instanceof Date) {
			this.selectedDate = day;
			this.getReservationsFromDate();
		}
	}

	getReservationsFromDate() {
		const restaurantId = chosenRestaurantId();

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

	viewReservation(id: number, reservationView: any) {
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

	openRemoveReservationModal(id: number, modal: any) {
		this.reservationToRemove = id;
		this.removalError = null;
		this.open(modal, 'modal-basic-title');
	}

	removeReservation(modal: any) {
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
