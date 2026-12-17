import { Routes } from '@angular/router';

import { authenticationGuard } from '../guard/authentication.guard';

export const workerRoutes: Routes = [
	{
		path: '',
		loadComponent: () => import('./main-nav/main-nav.component').then((m) => m.MainNavComponent),
		children: [
			{
				path: '',
				loadComponent: () => import('./dashboard/dashboard.component').then((m) => m.DashboardComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager', 'waiter'],
				},
			},
			{
				path: 'dashboard',
				loadComponent: () => import('./dashboard/dashboard.component').then((m) => m.DashboardComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager', 'waiter'],
				},
			},
			{
				path: 'employees',
				loadComponent: () =>
					import('./employees-page/employees-page.component').then((m) => m.EmployeesPageComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager'],
				},
			},
			{
				path: 'news',
				loadComponent: () => import('./news-page/news-page.component').then((m) => m.NewsPageComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin'],
				},
			},
			{
				path: 'menu',
				loadComponent: () => import('./menu-page/menu-page.component').then((m) => m.MenuPageComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin'],
				},
			},
			{
				path: 'orders',
				loadComponent: () => import('./order-page/order-page.component').then((m) => m.OrderPageComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager', 'waiter'],
				},
			},
			{
				path: 'invoices',
				loadComponent: () =>
					import('./invoice-page/invoices/invoices.component').then((m) => m.InvoicesComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager'],
				},
			},
			{
				path: 'restaurant',
				loadComponent: () => import('./restaurant/restaurant.component').then((m) => m.RestaurantComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin'],
				},
			},
			{
				path: 'supply',
				loadComponent: () => import('./supply-page/supply-page.component').then((m) => m.SupplyPageComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager'],
				},
			},
			{
				path: 'statistics',
				loadComponent: () =>
					import('./statistics-page/statistics-page.component').then((m) => m.StatisticsPageComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager'],
				},
			},
			{
				path: 'reservations',
				loadComponent: () =>
					import('./reservations/reservations.component').then((m) => m.ReservationsComponent),
				canActivate: [authenticationGuard],
				data: {
					role: ['admin', 'manager'],
				},
			},
		],
	},
];
