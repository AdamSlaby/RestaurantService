import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

import { Observable } from 'rxjs';

import { publicRequest } from '../interceptor/public-request';
import { MailInfo } from '../model/mail-info';
import { API_URL } from './api-url';

@Injectable({
	providedIn: 'root',
})
export class MailService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/mail`;
	private SEND_MAIL = `${this.COMMON_URL}/`;

	sendMail(mailInfo: MailInfo): Observable<void> {
		return this.http.post<void>(this.SEND_MAIL, mailInfo, { context: publicRequest() });
	}
}
