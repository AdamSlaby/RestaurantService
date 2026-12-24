import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';

import { map, Observable } from 'rxjs';

import { errorsShownByPage } from '../interceptor/request-kind';
import { API_URL } from './api-url';

/** The employees' login, which the gateway runs with Keycloak; the browser holds only the session's cookie. */
@Service()
export class LoginService {
	private http = inject(HttpClient);

	/** Opened as a page, not requested: it leads to Keycloak's login page and back to the worker pages. */
	public readonly loginAddress = `${API_URL}/oauth2/authorization/keycloak`;
	private LOGOUT = `${API_URL}/logout`;

	/** Ends the session; gives the address of Keycloak's logout, to open next. */
	public logOut(): Observable<string> {
		return this.http
			.post(this.LOGOUT, null, { observe: 'response', context: errorsShownByPage() })
			.pipe(map((response) => response.headers.get('Location') ?? '/login'));
	}
}
