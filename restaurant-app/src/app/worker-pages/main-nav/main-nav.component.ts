import { NgIf, NgFor } from '@angular/common';
import {
	AfterViewInit,
	ChangeDetectorRef,
	Component,
	ElementRef,
	HostListener,
	OnDestroy,
	OnInit,
	ViewChild,
	ChangeDetectionStrategy,
} from '@angular/core';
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
} from '@ng-bootstrap/ng-bootstrap/dropdown';
import { of, Subscription } from 'rxjs';
import { catchError, startWith, switchMap } from 'rxjs/operators';

import { RestaurantShortInfo } from '../../model/restaurant/restaurant-short-info';
import { EmployeeService } from '../../service/employee.service';
import { PageNavigation } from '../../service/page-navigation';
import { RestaurantService } from '../../service/restaurant.service';
import { chosenRestaurantId } from '../../utility/chosen-restaurant';

@Component({
	selector: 'app-main-nav',
	templateUrl: './main-nav.component.html',
	styleUrls: ['./main-nav.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [
		RouterLink,
		NgIf,
		RouterLinkActive,
		FaIconComponent,
		NgbDropdown,
		NgbDropdownToggle,
		NgbDropdownMenu,
		NgbDropdownButtonItem,
		NgbDropdownItem,
		ReactiveFormsModule,
		FormsModule,
		NgFor,
		RouterOutlet,
	],
})
export class MainNavComponent implements OnInit, AfterViewInit, OnDestroy {
	private readonly subscriptions = new Subscription();
	@ViewChild('menu') private menu?: ElementRef<HTMLUListElement>;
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
	isCollapsed!: boolean;
	isNavCollapsed!: boolean;
	innerWidth!: number;
	innerHeight!: number;
	contentHeight!: number;
	navItemWidth!: number;
	restaurantId!: any;
	outletKey = 0;
	restaurants!: RestaurantShortInfo[];

	constructor(
		private cd: ChangeDetectorRef,
		private router: Router,
		private restaurantService: RestaurantService,
		private employeeService: EmployeeService,
		private pageNavigation: PageNavigation,
	) {
		this.subscriptions.add(
			this.router.events.subscribe(() => {
				const url = this.router.url;

				this.contentHeader = MainNavComponent.getHeader(url);
			}),
		);
	}

	ngOnInit(): void {
		this.isNavCollapsed = true;
		this.innerWidth = window.innerWidth;
		this.innerHeight = window.innerHeight;
		this.restaurantId = chosenRestaurantId();
		this.subscriptions.add(
			this.restaurantService.restaurantsChanged
				.pipe(
					startWith(undefined),
					switchMap(() =>
						this.restaurantService.getAllRestaurants().pipe(
							catchError((error) => {
								console.error(error);

								return of(this.restaurants ?? []);
							}),
						),
					),
				)
				.subscribe((data) => (this.restaurants = data)),
		);
	}

	ngOnDestroy(): void {
		this.subscriptions.unsubscribe();
	}

	ngAfterViewInit() {
		this.showMenu();
		this.setContentHeight();
		this.setMaxNavWidth();
	}

	@HostListener('window:resize')
	onResize() {
		this.innerWidth = window.innerWidth;
		this.innerHeight = window.innerHeight;
		this.resizeMenu();
		this.setContentHeight();
	}

	private setContentHeight() {
		const header = document.getElementById('header');

		if (header) {
			this.contentHeight = Math.floor(this.innerHeight - header.getBoundingClientRect().height - 1);
			this.cd.detectChanges();
		}
	}

	showMenu() {
		this.isNavCollapsed = !this.isNavCollapsed;

		if (this.innerWidth > 1200) {
			this.isCollapsed = this.isNavCollapsed;
		} else {
			if (this.isNavCollapsed) {
				this.isCollapsed = true;
			} else {
				this.isCollapsed = true;
			}
		}

		this.cd.detectChanges();
	}

	private resizeMenu() {
		this.isNavCollapsed = true;
		this.isCollapsed = this.isNavCollapsed;
	}

	private setMaxNavWidth() {
		setTimeout(() => {
			const ul = this.menu?.nativeElement;
			let maxWidth = 0;

			if (ul) {
				const children = ul.children;

				for (let i = 0; i < children.length; i++) {
					const span = children[i].children[0].children[1];

					if (span) {
						if (maxWidth < span.getBoundingClientRect().width) {
							maxWidth = span.getBoundingClientRect().width;
						}
					}
				}
			}

			this.navItemWidth = Math.ceil(maxWidth);
			this.cd.detectChanges();
		}, 500);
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
		localStorage.setItem('restaurantId', this.restaurantId + '');
		this.outletKey++;
	}

	isAdmin() {
		return localStorage.getItem('role') === 'admin';
	}

	isNotWaiter() {
		return localStorage.getItem('role') !== 'waiter';
	}

	getFullName() {
		return localStorage.getItem('fullName');
	}

	logout() {
		this.employeeService.logout().subscribe(
			() => this.endSession(),
			(error) => {
				console.error(error);
				this.endSession();
			},
		);
	}

	private endSession() {
		if (localStorage.getItem('accessToken') === null) {
			return;
		}

		localStorage.clear();
		this.pageNavigation.replace('/login');
	}
}
