import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { TranslatePipe } from '@ngx-translate/core';

import { LoginService } from '../../service/login.service';
import { PageNavigation } from '../../service/page-navigation';
import { FooterComponent } from '../../user-pages/common/footer/footer.component';
import { HeaderComponent } from '../../user-pages/common/header/header.component';

/** Where the employees' login starts, and where a logout and a failed login come back to. */
@Component({
	selector: 'app-login-page',
	templateUrl: './login-page.component.html',
	styleUrls: ['./login-page.component.scss'],
	imports: [TranslatePipe, HeaderComponent, FooterComponent],
})
export class LoginPageComponent {
	private readonly login = inject(LoginService);
	private readonly navigation = inject(PageNavigation);

	protected readonly failed = inject(ActivatedRoute).snapshot.queryParamMap.has('failed');

	protected openKeycloak(): void {
		this.navigation.assign(this.login.loginAddress);
	}
}
