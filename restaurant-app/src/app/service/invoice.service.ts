import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

import { Observable } from 'rxjs';

import { loadRequest } from '../interceptor/request-kind';
import { Invoice } from '../model/invoice/invoice';
import { InvoiceFilters } from '../model/invoice/invoice-filters';
import { InvoiceListView } from '../model/invoice/invoice-list-view';
import { InvoiceView } from '../model/invoice/invoice-view';
import { API_URL } from './api-url';

@Injectable({
	providedIn: 'root',
})
export class InvoiceService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/supply/invoice`;
	private GET_INVOICE = `${this.COMMON_URL}/`;
	private GET_INVOICE_LIST = `${this.COMMON_URL}/list`;
	private ADD_INVOICE = `${this.COMMON_URL}/`;
	private UPDATE_INVOICE = `${this.COMMON_URL}/`;

	getInvoice(invoiceNr: string): Observable<InvoiceView> {
		return this.http.get<InvoiceView>(this.GET_INVOICE + '?nr=' + invoiceNr);
	}

	getInvoiceList(filters: InvoiceFilters): Observable<InvoiceListView> {
		return this.http.post<InvoiceListView>(this.GET_INVOICE_LIST, filters, { context: loadRequest() });
	}

	addInvoice(invoice: Invoice): Observable<void> {
		return this.http.post<void>(this.ADD_INVOICE, invoice);
	}

	updateInvoice(invoice: Invoice, invoiceNr: string): Observable<void> {
		return this.http.put<void>(this.UPDATE_INVOICE + '?nr=' + invoiceNr, invoice);
	}
}
