import { Component, OnDestroy, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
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
import { of, Subscription } from 'rxjs';
import { catchError, startWith, switchMap } from 'rxjs/operators';

import { RestaurantShortInfo } from '../../model/restaurant/restaurant-short-info';
import { EmployeeService } from '../../service/employee.service';
import { RestaurantService } from '../../service/restaurant.service';
import { SessionService } from '../../service/session.service';

@Component({
	selector: 'app-main-nav',
	templateUrl: './main-nav.component.html',
	styleUrls: ['./main-nav.component.scss'],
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
export class MainNavComponent implements OnInit, OnDestroy {
	private session = inject(SessionService);
	private router = inject(Router);
	private restaurantService = inject(RestaurantService);
	private employeeService = inject(EmployeeService);

	private readonly subscriptions = new Subscription();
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
	contentHeader!: string;
	isNavCollapsed = false;
	restaurantId: string | null = null;
	outletKey = 0;
	restaurants!: RestaurantShortInfo[];

	constructor() {
		this.subscriptions.add(
			this.router.events.subscribe(() => {
				const url = this.router.url;

				this.contentHeader = MainNavComponent.getHeader(url);
			}),
		);
	}

	ngOnInit(): void {
		this.restaurantId = this.session.chosenRestaurant();
		this.subscriptions.add(
			this.restaurantService.restaurantsChanged
				.pipe(
					startWith(undefined),
					switchMap(() =>
						this.restaurantService.getAllRestaurants().pipe(catchError(() => of(this.restaurants ?? []))),
					),
				)
				.subscribe((data) => (this.restaurants = data)),
		);
	}

	ngOnDestroy(): void {
		this.subscriptions.unsubscribe();
	}

	collapseMenu() {
		this.isNavCollapsed = true;
	}

	showMenu() {
		this.isNavCollapsed = !this.isNavCollapsed;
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

	changeRestaurantId() {
		this.session.chooseRestaurant(this.restaurantId);
		this.outletKey++;
	}

	isAdmin() {
		return this.session.role() === 'admin';
	}

	isNotWaiter() {
		return this.session.role() !== 'waiter';
	}

	getFullName() {
		return this.session.fullName();
	}

	logout() {
		this.employeeService.logout().subscribe(
			() => this.endSession(),
			() => this.endSession(),
		);
	}

	private endSession() {
		if (!this.session.isLoggedIn()) {
			return;
		}

		this.session.end();
		void this.router.navigateByUrl('/login', { replaceUrl: true });
	}
}
