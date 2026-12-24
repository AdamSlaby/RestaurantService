import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';

import { Observable } from 'rxjs';

import { loadRequest } from '../interceptor/request-kind';
import { Invoice } from '../model/invoice/invoice';
import { InvoiceFilters } from '../model/invoice/invoice-filters';
import { InvoiceListView } from '../model/invoice/invoice-list-view';
import { InvoiceView } from '../model/invoice/invoice-view';
import { SavedInvoice } from '../model/invoice/saved-invoice';
import { TaxRate } from '../model/invoice/tax-rate';
import { API_URL } from './api-url';

@Service()
export class InvoiceService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/supply/invoice`;
	private GET_INVOICE = `${this.COMMON_URL}/`;
	private GET_INVOICE_LIST = `${this.COMMON_URL}/list`;
	private GET_TAX_RATES = `${this.COMMON_URL}/tax-types`;
	private ADD_INVOICE = `${this.COMMON_URL}/`;
	private UPDATE_INVOICE = `${this.COMMON_URL}/`;

	public getInvoice(invoiceNr: string): Observable<InvoiceView> {
		return this.http.get<InvoiceView>(this.GET_INVOICE + '?nr=' + invoiceNr);
	}

	public getInvoiceList(filters: InvoiceFilters): Observable<InvoiceListView> {
		return this.http.post<InvoiceListView>(this.GET_INVOICE_LIST, filters, { context: loadRequest() });
	}

	public getTaxRates(): Observable<TaxRate[]> {
		return this.http.get<TaxRate[]>(this.GET_TAX_RATES);
	}

	public addInvoice(invoice: Invoice): Observable<SavedInvoice> {
		return this.http.post<SavedInvoice>(this.ADD_INVOICE, invoice);
	}

	public updateInvoice(invoice: Invoice, invoiceNr: string): Observable<SavedInvoice> {
		return this.http.put<SavedInvoice>(this.UPDATE_INVOICE + '?nr=' + invoiceNr, invoice);
	}
}
