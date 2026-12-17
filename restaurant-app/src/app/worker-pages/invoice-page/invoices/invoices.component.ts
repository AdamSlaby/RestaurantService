import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, ChangeDetectionStrategy, inject, viewChildren } from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPlus, faEye, faPenToSquare } from '@fortawesome/free-solid-svg-icons';
import { NgbDateAdapter, NgbInputDatepicker, NgbPagination, NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { Subscription } from 'rxjs';

import { NgbDateToDateAdapter } from 'src/app/adapter/datepicker-date-adapter';
import { NgbdSortableHeaderDirective } from 'src/app/directive/ngbd-sortable-header.directive';
import { InvoiceFilters } from 'src/app/model/invoice/invoice-filters';
import { SortDirection } from 'src/app/model/sort-direction';
import { InvoiceService } from 'src/app/service/invoice.service';

import { NgbdSortableHeaderDirective as NgbdSortableHeaderDirective_1 } from '../../../directive/ngbd-sortable-header.directive';
import { InvoiceListView } from '../../../model/invoice/invoice-list-view';
import { SortEvent } from '../../../model/sort-event';
import { SessionService } from '../../../service/session.service';
import { HtmlUtility } from '../../../utility/html-utility';
import { InvoiceFormComponent } from '../invoice-form/invoice-form.component';

@Component({
	selector: 'app-invoices',
	templateUrl: './invoices.component.html',
	styleUrls: ['./invoices.component.scss'],
	providers: [{ provide: NgbDateAdapter, useClass: NgbDateToDateAdapter }],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [
		ReactiveFormsModule,
		FormsModule,
		NgbInputDatepicker,
		FaIconComponent,
		NgbdSortableHeaderDirective_1,
		NgbTooltip,
		NgbPagination,
		InvoiceFormComponent,
		CurrencyPipe,
		DatePipe,
	],
})
export class InvoicesComponent implements OnInit {
	private listRequest?: Subscription;
	private session = inject(SessionService);
	private invoiceService = inject(InvoiceService);

	readonly headers = viewChildren(NgbdSortableHeaderDirective);
	faPlus = faPlus;
	faEye = faEye;
	faPenToSquare = faPenToSquare;
	chosenInvoice = '';
	chosenInvoiceDate?: Date | null;
	chosenSellerName = '';
	pageNr!: number;
	showInvoiceDetails = false;
	previousPage!: number;
	selectedInvoiceNr!: string;
	invoiceList!: InvoiceListView;
	restaurantChosen = this.session.chosenRestaurant() !== null;
	sortEvent: SortEvent | null = null;

	ngOnInit(): void {
		this.pageNr = 1;
		this.previousPage = 1;
		this.getInvoiceList(this.filters);
	}

	getInvoiceList(filters: InvoiceFilters) {
		this.listRequest?.unsubscribe();
		this.listRequest = this.invoiceService.getInvoiceList(filters).subscribe(
			(data) => {
				this.invoiceList = data;
				this.invoiceList.invoices.forEach((el) => (el.date = new Date(el.date)));
			},
			(error) => {
				console.error(error);
			},
		);
	}

	filterInvoices() {
		this.pageNr = 1;
		this.previousPage = 1;

		const filters = this.filters;

		filters.pageNr = 0;
		this.getInvoiceList(filters);
	}

	resetFilters() {
		this.chosenInvoice = '';
		this.chosenInvoiceDate = null;
		this.chosenSellerName = '';
		this.pageNr = 1;
		this.previousPage = 1;
		this.sortEvent = null;
		this.headers().forEach((header) => (header.direction = SortDirection.EMPTY));
		this.getInvoiceList(this.filters);
	}

	addNewInvoice() {
		this.selectedInvoiceNr = '';
		this.showInvoiceDetails = true;
		setTimeout(() => {
			HtmlUtility.scrollIntoView('invoiceInfo');
		}, 50);
	}

	onSort($event: SortEvent) {
		this.headers()
			.filter((header) => header.sortable() !== $event.column)
			.forEach((header) => (header.direction = SortDirection.EMPTY));
		this.sortEvent = $event;
		this.getInvoiceList(this.filters);
	}

	editInvoice(nr: string) {
		this.selectedInvoiceNr = nr;
		this.showInvoiceDetails = true;
		setTimeout(() => {
			HtmlUtility.scrollIntoView('invoiceInfo');
		}, 50);
	}

	loadPage(page: number) {
		const filters = this.filters;

		filters.pageNr = page - 1;

		if (this.previousPage !== this.pageNr) {
			this.listRequest?.unsubscribe();
			this.listRequest = this.invoiceService.getInvoiceList(filters).subscribe(
				(data) => {
					this.previousPage = this.pageNr;
					this.pageNr = page;
					this.invoiceList = data;
					this.invoiceList.invoices.forEach((el) => (el.date = new Date(el.date)));
				},
				(error) => {
					console.error(error);
				},
			);
		}
	}

	closeInvoiceDetails() {
		this.showInvoiceDetails = false;
	}

	get filters(): InvoiceFilters {
		return {
			restaurantId: this.session.chosenRestaurant(),
			nr: this.chosenInvoice,
			date: this.chosenInvoiceDate,
			sellerName: this.chosenSellerName,
			sortEvent: this.sortEvent,
			pageNr: this.pageNr - 1,
		};
	}
}
