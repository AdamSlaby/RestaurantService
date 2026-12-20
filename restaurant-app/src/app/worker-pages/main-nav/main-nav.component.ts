import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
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
	changeDetection: ChangeDetectionStrategy.Eager,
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

	faBars = faBars;
	faXmark = faXmark;
	faArrowRightFromBracket = faArrowRightFromBracket;
	faPeopleGroup = faPeopleGroup;
	faUser = faUser;
	faHouseChimney = faHouseChimney;
	faBoxesStacked = faBoxesStacked;
	faNewspaper = faNewspaper;
	faCartShopping = faCartShopping;
	faUtensils = faUtensils;
	faChartLine = faChartLine;
	faInfo = faInfo;
	faFileInvoice = faFileInvoice;
	faCalendarDays = faCalendarDays;
	/** The page title, from the address. */
	readonly contentHeader = toSignal(this.router.events.pipe(map(() => MainNavComponent.getHeader(this.router.url))), {
		initialValue: MainNavComponent.getHeader(this.router.url),
	});
	readonly isNavCollapsed = signal(false);
	outletKey = 0;

	collapseMenu() {
		this.isNavCollapsed.set(true);
	}

	showMenu() {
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

	changeRestaurant(restaurantId: string | null) {
		this.session.chooseRestaurant(restaurantId);
		this.outletKey++;
	}

	async logout(): Promise<void> {
		if (await this.store.logOut()) {
			void this.router.navigateByUrl('/login', { replaceUrl: true });
		}
	}
}
