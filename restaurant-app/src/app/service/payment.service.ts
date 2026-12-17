import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

import { Observable } from 'rxjs';

import { GeneralService } from './general.service';

@Injectable({
	providedIn: 'root',
})
export class PaymentService {
	private http = inject(HttpClient);

	private COMMON_URL = `${GeneralService.BASE_URL}/order/pay`;
	private PAY_PAYPAL = `${this.COMMON_URL}/paypal/`;
	private PAY_PAYU = `${this.COMMON_URL}/payu/`;

	payPayPal(orderId: number): Observable<any> {
		return this.http.get(this.PAY_PAYPAL + orderId, { responseType: 'text' });
	}

	payPayU(orderId: number): Observable<any> {
		return this.http.get(this.PAY_PAYU + orderId, { responseType: 'text' });
	}
}
