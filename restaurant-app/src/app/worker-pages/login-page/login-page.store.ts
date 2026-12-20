import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';

import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';

import { Credentials } from '../../model/credentials';
import { EmployeeService } from '../../service/employee.service';
import { SessionStore } from '../../store/session.store';
import { ErrorUtility } from '../../utility/error-utility';

/** The same for a wrong username and a wrong password, so the page does not tell which one exists. */
const INVALID_CREDENTIALS = 'Hasło lub nazwa użytkownika są nieprawidłowe';

interface LoginPageState {
	/** The reasons the last login failed, by form field. */
	errors: Map<string, string>;
}

/** The worker login page: logging in and starting the employee's session. */
export const LoginPageStore = signalStore(
	withState<LoginPageState>(() => ({ errors: new Map() })),
	withMethods((store, employeeService = inject(EmployeeService), session = inject(SessionStore)) => ({
		/** Logs in and starts the session; false, with the reasons in `errors`, when it fails. */
		logIn(credentials: Credentials): Promise<boolean> {
			patchState(store, { errors: new Map<string, string>() });

			return firstValueFrom(employeeService.login(credentials)).then(
				(login) => {
					session.start(login);

					return true;
				},
				(error: unknown) => {
					patchState(store, {
						errors:
							error instanceof HttpErrorResponse && error.status === 401
								? new Map([['password', INVALID_CREDENTIALS]])
								: ErrorUtility.fieldErrors(error),
					});

					return false;
				},
			);
		},
	})),
);
