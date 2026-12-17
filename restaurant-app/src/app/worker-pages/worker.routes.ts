import { Routes } from '@angular/router';

import { authenticationGuard } from '../guard/authentication.guard';
import { DashboardComponent } from './dashboard/dashboard.component';
import { EmployeesPageComponent } from './employees-page/employees-page.component';
import { InvoicesComponent } from './invoice-page/invoices/invoices.component';
import { MainNavComponent } from './main-nav/main-nav.component';
import { MenuPageComponent } from './menu-page/menu-page.component';
import { NewsPageComponent } from './news-page/news-page.component';
import { OrderPageComponent } from './order-page/order-page.component';
import { ReservationsComponent } from './reservations/reservations.component';
import { RestaurantComponent } from './restaurant/restaurant.component';
import { StatisticsPageComponent } from './statistics-page/statistics-page.component';
import { SupplyPageComponent } from './supply-page/supply-page.component';

export const workerRoutes: Routes = [
	{
		path: '',
		component: MainNavComponent,
		children: [
			{
				path: '',
				component: DashboardComponent,
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager', 'waiter'],
				},
			},
			{
				path: 'dashboard',
				component: DashboardComponent,
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager', 'waiter'],
				},
			},
			{
				path: 'employees',
				component: EmployeesPageComponent,
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager'],
				},
			},
			{
				path: 'news',
				component: NewsPageComponent,
				canActivate: [authenticationGuard],
				data: {
					role: ['admin'],
				},
			},
			{
				path: 'menu',
				component: MenuPageComponent,
				canActivate: [authenticationGuard],
				data: {
					role: ['admin'],
				},
			},
			{
				path: 'orders',
				component: OrderPageComponent,
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager', 'waiter'],
				},
			},
			{
				path: 'invoices',
				component: InvoicesComponent,
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager'],
				},
			},
			{
				path: 'restaurant',
				component: RestaurantComponent,
				canActivate: [authenticationGuard],
				data: {
					role: ['admin'],
				},
			},
			{
				path: 'supply',
				component: SupplyPageComponent,
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager'],
				},
			},
			{
				path: 'statistics',
				component: StatisticsPageComponent,
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager'],
				},
			},
			{
				path: 'reservations',
				component: ReservationsComponent,
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager'],
				},
			},
		],
	},
];
