import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { Router } from '@angular/router';

import { TranslatePipe } from '@ngx-translate/core';

import { notBlank, notLongerThan } from '../../forms/rules';
import { serverErrors } from '../../forms/server-errors';
import { MessageTextPipe } from '../../i18n/message-text.pipe';
import { Credentials } from '../../model/credentials';
import { FieldErrorsComponent } from '../../shared/field-errors/field-errors.component';
import { FooterComponent } from '../../user-pages/common/footer/footer.component';
import { HeaderComponent } from '../../user-pages/common/header/header.component';
import { LoginPageStore } from './login-page.store';

@Component({
	selector: 'app-login-page',
	templateUrl: './login-page.component.html',
	styleUrls: ['./login-page.component.scss'],
	providers: [LoginPageStore],
	imports: [
		MessageTextPipe,
		TranslatePipe,
		FieldErrorsComponent,
		HeaderComponent,
		FormRoot,
		FormField,
		FooterComponent,
	],
})
export class LoginPageComponent {
	protected readonly store = inject(LoginPageStore);
	private router = inject(Router);

	private readonly credentials = signal<Credentials>({ username: '', password: '' });
	protected readonly loginForm = form(
		this.credentials,
		(path) => {
			notBlank(path.username, 'login.page.username.required');
			notLongerThan(path.username, 30, 'login.page.username.tooLong');
			required(path.password, { message: 'login.page.password.required' });
			notLongerThan(path.password, 30, 'login.page.password.tooLong');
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
