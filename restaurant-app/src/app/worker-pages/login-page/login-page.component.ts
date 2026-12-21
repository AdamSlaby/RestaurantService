import { Component, inject } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { FooterComponent } from '../../user-pages/common/footer/footer.component';
import { HeaderComponent } from '../../user-pages/common/header/header.component';
import { notBlankValidator } from '../../validators/not-blank-validator';
import { LoginPageStore } from './login-page.store';

@Component({
	selector: 'app-login-page',
	templateUrl: './login-page.component.html',
	styleUrls: ['./login-page.component.scss'],
	providers: [LoginPageStore],
	imports: [HeaderComponent, ReactiveFormsModule, FooterComponent],
})
export class LoginPageComponent {
	protected readonly store = inject(LoginPageStore);
	private fb = inject(FormBuilder);
	private router = inject(Router);

	protected loginForm = this.fb.nonNullable.group({
		username: ['', [notBlankValidator]],
		password: ['', [Validators.required]],
	});

	protected get f() {
		return this.loginForm.controls;
	}

	protected async onSubmit(): Promise<void> {
		if (await this.store.logIn(this.loginForm.getRawValue())) {
			void this.router.navigateByUrl('/admin');
		} else {
			this.loginForm.markAsPristine();
		}
	}
}
