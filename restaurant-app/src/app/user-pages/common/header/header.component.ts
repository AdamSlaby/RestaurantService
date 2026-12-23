import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import {
	NgbCollapse,
	NgbDropdown,
	NgbDropdownToggle,
	NgbDropdownMenu,
	NgbDropdownItem,
} from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { LanguageSwitcherComponent } from '../../../shared/language-switcher/language-switcher.component';

@Component({
	selector: 'app-header',
	templateUrl: './header.component.html',
	styleUrls: ['./header.component.scss'],
	imports: [
		LanguageSwitcherComponent,
		TranslatePipe,
		RouterLink,
		NgbCollapse,
		RouterLinkActive,
		NgbDropdown,
		NgbDropdownToggle,
		NgbDropdownMenu,
		NgbDropdownItem,
	],
})
export class HeaderComponent {
	public isMenuCollapsed = true;
}
