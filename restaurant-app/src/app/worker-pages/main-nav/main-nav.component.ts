import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
	faArrowRightFromBracket,
	faBars,
	faBoxesStacked,
	faCartShopping,
	faChartLine,
	faHouseChimney,
	faInfo,
	faNewspaper,
	faPeopleGroup,
	faUser,
	faUtensils,
	faXmark,
	faFileInvoice,
	faCalendarDays,
} from '@fortawesome/free-solid-svg-icons';
import {
	NgbDropdown,
	NgbDropdownToggle,
	NgbDropdownMenu,
	NgbDropdownButtonItem,
	NgbDropdownItem,
} from '@ng-bootstrap/ng-bootstrap';
import { map } from 'rxjs';

import { SessionStore } from '../../store/session.store';
import { MainNavStore } from './main-nav.store';

@Component({
	selector: 'app-main-nav',
	templateUrl: './main-nav.component.html',
	styleUrls: ['./main-nav.component.scss'],
	providers: [MainNavStore],
	host: { '(window:resize)': 'collapseMenu()' },
	imports: [
		RouterLink,
		RouterLinkActive,
		FaIconComponent,
		NgbDropdown,
		NgbDropdownToggle,
		NgbDropdownMenu,
		NgbDropdownButtonItem,
		NgbDropdownItem,
		ReactiveFormsModule,
		FormsModule,
		RouterOutlet,
	],
})
export class MainNavComponent {
	protected readonly store = inject(MainNavStore);
	protected readonly session = inject(SessionStore);
	private router = inject(Router);

	protected faBars = faBars;
	protected faXmark = faXmark;
	protected faArrowRightFromBracket = faArrowRightFromBracket;
	protected faPeopleGroup = faPeopleGroup;
	protected faUser = faUser;
	protected faHouseChimney = faHouseChimney;
	protected faBoxesStacked = faBoxesStacked;
	protected faNewspaper = faNewspaper;
	protected faCartShopping = faCartShopping;
	protected faUtensils = faUtensils;
	protected faChartLine = faChartLine;
	protected faInfo = faInfo;
	protected faFileInvoice = faFileInvoice;
	protected faCalendarDays = faCalendarDays;
	/** The page title, from the address. */
	protected readonly contentHeader = toSignal(
		this.router.events.pipe(map(() => MainNavComponent.getHeader(this.router.url))),
		{
			initialValue: MainNavComponent.getHeader(this.router.url),
		},
	);
	protected readonly isNavCollapsed = signal(false);

	protected collapseMenu(): void {
		this.isNavCollapsed.set(true);
	}

	protected showMenu(): void {
		this.isNavCollapsed.update((collapsed) => !collapsed);
	}

	private static getHeader(url: string): string {
		switch (url) {
			case '/admin':
			case '/admin/dashboard':
				return 'Panel główny';
			case '/admin/orders':
				return 'Zamówienia';
			case '/admin/employees':
				return 'Pracownicy';
			case '/admin/supply':
				return 'Zaopatrzenie';
			case '/admin/news':
				return 'Aktualności';
			case '/admin/menu':
				return 'Menu';
			case '/admin/statistics':
				return 'Statystyki';
			case '/admin/restaurant':
				return 'Restauracja';
			case '/admin/invoices':
				return 'Faktury';
			case '/admin/reservations':
				return 'Rezerwacje';
			default:
				return '';
		}
	}

	protected changeRestaurant(restaurantId: string | null): void {
		this.session.chooseRestaurant(restaurantId);
	}

	protected async logout(): Promise<void> {
		if (await this.store.logOut()) {
			void this.router.navigateByUrl('/login', { replaceUrl: true });
		}
	}
}
