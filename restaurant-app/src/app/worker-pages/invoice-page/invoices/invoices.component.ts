import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, linkedSignal, viewChildren } from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPlus, faEye, faPenToSquare } from '@fortawesome/free-solid-svg-icons';
import { NgbDateAdapter, NgbInputDatepicker, NgbPagination, NgbTooltip } from '@ng-bootstrap/ng-bootstrap';

import { NgbDateToDateAdapter } from 'src/app/adapter/datepicker-date-adapter';
import { SortDirection } from 'src/app/model/sort-direction';

import { NgbdSortableHeaderDirective } from '../../../directive/ngbd-sortable-header.directive';
import { SortEvent } from '../../../model/sort-event';
import { SessionStore } from '../../../store/session.store';
import { HtmlUtility } from '../../../utility/html-utility';
import { InvoiceFormComponent } from '../invoice-form/invoice-form.component';
import { InvoicesStore } from './invoices.store';

@Component({
	selector: 'app-invoices',
	templateUrl: './invoices.component.html',
	styleUrls: ['./invoices.component.scss'],
	providers: [InvoicesStore, { provide: NgbDateAdapter, useClass: NgbDateToDateAdapter }],
	imports: [
		ReactiveFormsModule,
		FormsModule,
		NgbInputDatepicker,
		FaIconComponent,
		NgbdSortableHeaderDirective,
		NgbTooltip,
		NgbPagination,
		InvoiceFormComponent,
		CurrencyPipe,
		DatePipe,
	],
})
export class InvoicesComponent {
	protected readonly store = inject(InvoicesStore);

	private readonly headers = viewChildren(NgbdSortableHeaderDirective);
	protected faPlus = faPlus;
	protected faEye = faEye;
	protected faPenToSquare = faPenToSquare;
	protected chosenInvoice = '';
	protected chosenInvoiceDate?: Date | null;
	protected chosenSellerName = '';
	/** Whether the details panel is open; it closes when another restaurant is chosen. */
	protected readonly showInvoiceDetails = linkedSignal({
		source: inject(SessionStore).chosenRestaurant,
		computation: () => false,
	});
	protected selectedInvoiceNr = '';

	protected filterInvoices(): void {
		this.store.search({ nr: this.chosenInvoice, date: this.chosenInvoiceDate, sellerName: this.chosenSellerName });
	}

	protected resetFilters(): void {
		this.chosenInvoice = '';
		this.chosenInvoiceDate = null;
		this.chosenSellerName = '';
		this.headers().forEach((header) => (header.direction = SortDirection.EMPTY));
		this.store.reset();
	}

	protected addNewInvoice(): void {
		this.showDetails('');
	}

	protected onSort($event: SortEvent): void {
		this.headers()
			.filter((header) => header.appSortable() !== $event.column)
			.forEach((header) => (header.direction = SortDirection.EMPTY));
		this.store.sortBy($event);
	}

	protected editInvoice(invoiceNr: string): void {
		this.showDetails(invoiceNr);
	}

	protected closeInvoiceDetails(): void {
		this.showInvoiceDetails.set(false);
	}

	private showDetails(invoiceNr: string): void {
		this.selectedInvoiceNr = invoiceNr;
		this.showInvoiceDetails.set(true);
		setTimeout(() => {
			HtmlUtility.scrollIntoView('invoiceInfo');
		}, 50);
	}
}
