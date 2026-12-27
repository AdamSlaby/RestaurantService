import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import {
	NgbCollapse,
	NgbDropdown,
	NgbDropdownToggle,
	NgbDropdownMenu,
	NgbDropdownItem,
} from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { inEachLanguage } from '../../../i18n/in-each-language';
import { LanguageSwitcherComponent } from '../../../shared/language-switcher/language-switcher.component';
import { DishTypesStore } from '../../../store/dish-types.store';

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
	protected readonly dishTypes = inject(DishTypesStore);

	public isMenuCollapsed = true;

	constructor() {
		this.dishTypes.load(inEachLanguage(() => undefined));
	}
}
