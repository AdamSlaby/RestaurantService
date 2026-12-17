import { NgClass } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
	AfterViewInit,
	ChangeDetectorRef,
	Component,
	HostListener,
	ChangeDetectionStrategy,
	inject,
} from '@angular/core';
import { UntypedFormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';

import { Credentials } from '../../model/credentials';
import { LoginResponse } from '../../model/login-response';
import { EmployeeService } from '../../service/employee.service';
import { PageNavigation } from '../../service/page-navigation';
import { FooterComponent } from '../../user-pages/common/footer/footer.component';
import { HeaderComponent } from '../../user-pages/common/header/header.component';
import { notBlankValidator } from '../../validators/not-blank-validator';

/** The same for a wrong username and a wrong password, so the page does not tell which one exists. */
const INVALID_CREDENTIALS = 'Hasło lub nazwa użytkownika są nieprawidłowe';

@Component({
	selector: 'app-login-page',
	templateUrl: './login-page.component.html',
	styleUrls: ['./login-page.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [HeaderComponent, ReactiveFormsModule, NgClass, FooterComponent],
})
export class LoginPageComponent implements AfterViewInit {
	private fb = inject(UntypedFormBuilder);
	private cd = inject(ChangeDetectorRef);
	private employeeService = inject(EmployeeService);
	private pageNavigation = inject(PageNavigation);

	innerWidth!: number;
	innerHeight!: number;
	sectionHeight!: string;
	loginResponse!: LoginResponse;
	loginForm = this.fb.group({
		username: ['', [notBlankValidator]],
		password: ['', [Validators.required]],
	});
	loading = false;
	errors: Map<string, string> = new Map<string, string>();

	ngAfterViewInit() {
		this.innerHeight = window.innerHeight;
		this.innerWidth = window.innerWidth;
		this.setSectionHeight();
	}

	@HostListener('window:resize')
	onResize() {
		this.innerHeight = window.innerHeight;
		this.innerWidth = window.innerWidth;
		this.setSectionHeight();
	}

	get f() {
		return this.loginForm.controls;
	}

	onSubmit() {
		this.errors.clear();

		const credentials: Credentials = {
			username: this.loginForm.get('username')?.value,
			password: this.loginForm.get('password')?.value,
		};

		this.loading = true;
		this.employeeService.login(credentials).subscribe(
			(data) => {
				this.loading = false;
				this.loginResponse = data;
				localStorage.setItem('accessToken', this.loginResponse.accessToken);
				localStorage.setItem('refreshToken', this.loginResponse.refreshToken);
				localStorage.setItem('role', this.loginResponse.role);
				localStorage.setItem('fullName', this.loginResponse.fullName);
				localStorage.setItem('restaurantId', this.loginResponse.restaurantId.toString());
				localStorage.setItem('employeeId', this.loginResponse.employeeId.toString());
				this.pageNavigation.assign('/admin');
			},
			(error: HttpErrorResponse) => {
				this.errors =
					error.status === 401
						? new Map([['password', INVALID_CREDENTIALS]])
						: new Map(Object.entries(error.error));
				this.loginForm.markAsPristine();
				this.loading = false;
				console.error(error);
			},
		);
	}

	setSectionHeight() {
		if (this.innerHeight > 841 && this.innerWidth > 1500) {
			const header = document.getElementById('header');
			const footer = document.getElementById('footer');

			if (header && footer) {
				this.sectionHeight =
					Math.ceil(
						this.innerHeight -
							(header.getBoundingClientRect().height + footer.getBoundingClientRect().height),
					) + 'px';
			} else {
				this.sectionHeight = 'auto';
			}
		} else {
			this.sectionHeight = 'auto';
		}

		this.cd.detectChanges();
	}
}
