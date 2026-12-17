import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

import { Observable } from 'rxjs';

import { publicRequest } from '../interceptor/public-request';
import { actionRequest } from '../interceptor/request-kind';
import { API_URL } from './api-url';

@Injectable({
	providedIn: 'root',
})
export class PaymentService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/order/pay`;
	private PAY_PAYPAL = `${this.COMMON_URL}/paypal/`;
	private PAY_PAYU = `${this.COMMON_URL}/payu/`;

	payPayPal(orderId: number): Observable<string> {
		return this.http.get(this.PAY_PAYPAL + orderId, {
			responseType: 'text',
			context: actionRequest(publicRequest()),
		});
	}

	payPayU(orderId: number): Observable<string> {
		return this.http.get(this.PAY_PAYU + orderId, {
			responseType: 'text',
			context: actionRequest(publicRequest()),
		});
	}
}
