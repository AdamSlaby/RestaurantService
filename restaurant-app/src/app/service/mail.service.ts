import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';

import { Observable } from 'rxjs';

import { publicRequest } from '../interceptor/public-request';
import { MailInfo } from '../model/mail-info';
import { API_URL } from './api-url';

@Service()
export class MailService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/mail`;
	private SEND_MAIL = `${this.COMMON_URL}/`;

	public sendMail(mailInfo: MailInfo): Observable<void> {
		return this.http.post<void>(this.SEND_MAIL, mailInfo, { context: publicRequest() });
	}
}
