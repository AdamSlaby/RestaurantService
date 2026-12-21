import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
import { Router } from '@angular/router';

import { notBlank } from '../../forms/rules';
import { serverErrors } from '../../forms/server-errors';
import { Credentials } from '../../model/credentials';
import { FooterComponent } from '../../user-pages/common/footer/footer.component';
import { HeaderComponent } from '../../user-pages/common/header/header.component';
import { LoginPageStore } from './login-page.store';

@Component({
	selector: 'app-login-page',
	templateUrl: './login-page.component.html',
	styleUrls: ['./login-page.component.scss'],
	providers: [LoginPageStore],
	imports: [HeaderComponent, FormRoot, FormField, FooterComponent],
})
export class LoginPageComponent {
	protected readonly store = inject(LoginPageStore);
	private router = inject(Router);

	private readonly credentials = signal<Credentials>({ username: '', password: '' });
	protected readonly loginForm = form(
		this.credentials,
		(path) => {
			notBlank(path.username, 'Nazwa użytkownika jest wymagana');
			maxLength(path.username, 30);
			required(path.password, { message: 'Hasło jest wymagane' });
			maxLength(path.password, 30);
		},
		{
			submission: {
				action: async (field) => {
					if (await this.store.logIn(field().value())) {
						await this.router.navigateByUrl('/admin');

						return undefined;
					}

					return serverErrors(this.store.errors(), {}, field);
				},
				onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
			},
		},
	);
}
