import { Routes } from '@angular/router';

import { authenticationGuard } from '../guard/authentication.guard';

export const workerRoutes: Routes = [
	{
		path: '',
		loadComponent: () => import('./main-nav/main-nav.component').then((module) => module.MainNavComponent),
		children: [
			{
				path: '',
				loadComponent: () =>
					import('./dashboard/dashboard.component').then((module) => module.DashboardComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager', 'waiter'],
				},
			},
			{
				path: 'dashboard',
				loadComponent: () =>
					import('./dashboard/dashboard.component').then((module) => module.DashboardComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager', 'waiter'],
				},
			},
			{
				path: 'employees',
				loadComponent: () =>
					import('./employees-page/employees-page.component').then((module) => module.EmployeesPageComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager'],
				},
			},
			{
				path: 'news',
				loadComponent: () =>
					import('./news-page/news-page.component').then((module) => module.NewsPageComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin'],
				},
			},
			{
				path: 'menu',
				loadComponent: () =>
					import('./menu-page/menu-page.component').then((module) => module.MenuPageComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin'],
				},
			},
			{
				path: 'orders',
				loadComponent: () =>
					import('./order-page/order-page.component').then((module) => module.OrderPageComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager', 'waiter'],
				},
			},
			{
				path: 'invoices',
				loadComponent: () =>
					import('./invoice-page/invoices/invoices.component').then((module) => module.InvoicesComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager'],
				},
			},
			{
				path: 'restaurant',
				loadComponent: () =>
					import('./restaurant/restaurant.component').then((module) => module.RestaurantComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin'],
				},
			},
			{
				path: 'supply',
				loadComponent: () =>
					import('./supply-page/supply-page.component').then((module) => module.SupplyPageComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager'],
				},
			},
			{
				path: 'statistics',
				loadComponent: () =>
					import('./statistics-page/statistics-page.component').then(
						(module) => module.StatisticsPageComponent,
					),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager'],
				},
			},
			{
				path: 'reservations',
				loadComponent: () =>
					import('./reservations/reservations.component').then((module) => module.ReservationsComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager'],
				},
			},
		],
	},
];
