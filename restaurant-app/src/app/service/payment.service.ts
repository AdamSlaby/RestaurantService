import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';

import { Observable } from 'rxjs';

import { publicRequest } from '../interceptor/public-request';
import { actionRequest } from '../interceptor/request-kind';
import { ReservedOrder } from '../model/order/reserved-order';
import { API_URL } from './api-url';

@Service()
export class PaymentService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/order/pay`;
	private PAY_PAYPAL = `${this.COMMON_URL}/paypal/`;
	private PAY_PAYU = `${this.COMMON_URL}/payu/`;

	public payPayPal({ orderId, secret }: ReservedOrder): Observable<string> {
		return this.http.post(
			this.PAY_PAYPAL + orderId,
			{ secret },
			{ responseType: 'text', context: actionRequest(publicRequest()) },
		);
	}

	public payPayU({ orderId, secret }: ReservedOrder): Observable<string> {
		return this.http.post(
			this.PAY_PAYU + orderId,
			{ secret },
			{ responseType: 'text', context: actionRequest(publicRequest()) },
		);
	}
}
