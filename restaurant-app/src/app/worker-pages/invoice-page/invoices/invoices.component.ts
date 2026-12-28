import { Component, inject, linkedSignal, signal, viewChildren } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPlus, faEye, faPenToSquare, faFileInvoice } from '@fortawesome/free-solid-svg-icons';
import { NgbDateAdapter, NgbInputDatepicker, NgbPagination, NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { NgbPlainDateAdapter } from 'src/app/adapter/datepicker-adapter';
import { SortDirection } from 'src/app/model/sort-direction';

import { withoutEmpty } from '../../../forms/filters';
import { SortEvent } from '../../../model/sort-event';
import { LocalDatePipe } from '../../../pipe/local-date.pipe';
import { MoneyPipe } from '../../../pipe/money.pipe';
import { CalendarToggleComponent } from '../../../shared/calendar-toggle/calendar-toggle.component';
import { ListStateComponent } from '../../../shared/list-state/list-state.component';
import { SortableHeaderComponent } from '../../../shared/sortable-header/sortable-header.component';
import { SessionStore } from '../../../store/session.store';
import { HtmlUtility } from '../../../utility/html-utility';
import { InvoiceFormComponent } from '../invoice-form/invoice-form.component';
import { InvoicesStore } from './invoices.store';

/** The invoices list's filters as typed; the day is sent only once chosen. */
interface InvoiceFilterDraft {
	nr: string;
	date: Temporal.PlainDate | null;
	sellerName: string;
}

const NO_FILTERS: InvoiceFilterDraft = { nr: '', date: null, sellerName: '' };

@Component({
	selector: 'app-invoices',
	templateUrl: './invoices.component.html',
	providers: [InvoicesStore, { provide: NgbDateAdapter, useClass: NgbPlainDateAdapter }],
	imports: [
		LocalDatePipe,
		MoneyPipe,
		TranslatePipe,
		CalendarToggleComponent,
		FormField,
		NgbInputDatepicker,
		FaIconComponent,
		ListStateComponent,
		SortableHeaderComponent,
		NgbTooltip,
		NgbPagination,
		InvoiceFormComponent,
	],
})
export class InvoicesComponent {
	protected readonly store = inject(InvoicesStore);

	private readonly headers = viewChildren(SortableHeaderComponent);
	protected faPlus = faPlus;
	protected faEye = faEye;
	protected readonly faFileInvoice = faFileInvoice;
	protected faPenToSquare = faPenToSquare;
	private readonly filterDraft = signal<InvoiceFilterDraft>(NO_FILTERS);
	/** The filters as typed, applied by Szukaj. */
	protected readonly filters = form(this.filterDraft);
	/** Whether the details panel is open; it closes when another restaurant is chosen. */
	protected readonly showInvoiceDetails = linkedSignal({
		source: inject(SessionStore).chosenRestaurant,
		computation: () => false,
	});
	protected selectedInvoiceNr = '';

	protected filterInvoices(): void {
		const { nr, date, sellerName } = this.filters().value();

		this.store.search({ nr, ...withoutEmpty({ date }), sellerName });
	}

	protected resetFilters(): void {
		this.filters().reset(NO_FILTERS);
		this.headers().forEach((header) => header.direction.set(SortDirection.EMPTY));
		this.store.reset();
	}

	protected addNewInvoice(): void {
		this.showDetails('');
	}

	protected onSort($event: SortEvent): void {
		this.headers()
			.filter((header) => header.appSortable() !== $event.column)
			.forEach((header) => header.direction.set(SortDirection.EMPTY));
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
