import { Routes } from '@angular/router';

import { environment } from '../environments/environment';
import { loggedInGuard } from './guard/logged-in.guard';
import { reservationGuard } from './guard/reservation.guard';
import { restaurantGuard } from './guard/restaurant.guard';
import { unauthenticatedGuard } from './guard/unauthenticated.guard';
import { PageNotFoundComponent } from './user-pages/common/page-not-found/page-not-found.component';
import { ContactComponent } from './user-pages/contact/contact.component';
import { MainPageComponent } from './user-pages/main-page/main-page.component';
import { MenuComponent } from './user-pages/menu-page/menu/menu.component';
import { NewsFeedComponent } from './user-pages/news-page/news-feed/news-feed.component';
import { NewsInfoComponent } from './user-pages/news-page/news-info/news-info.component';
import { NewsComponent } from './user-pages/news-page/news/news.component';
import { OrderFoodComponent } from './user-pages/order-page/order-food/order-food.component';
import { OrderFormComponent } from './user-pages/order-page/order-form/order-form.component';
import { OrderComponent } from './user-pages/order-page/order/order.component';
import { CustomerReservationComponent } from './user-pages/reservation-page/customer-reservation/customer-reservation.component';
import { DateReservationComponent } from './user-pages/reservation-page/date-reservation/date-reservation.component';
import { ReservationDraftStore } from './user-pages/reservation-page/reservation-draft.store';
import { ReservationComponent } from './user-pages/reservation-page/reservation/reservation.component';
import { RestaurantPageComponent } from './user-pages/restaurant-page/restaurant-page.component';
import { LoginPageComponent } from './worker-pages/login-page/login-page.component';

export const routes: Routes = [
	{
		path: '',
		component: RestaurantPageComponent,
		pathMatch: 'full',
	},
	{
		path: 'main-site',
		component: MainPageComponent,
		canActivate: [restaurantGuard],
	},
	{
		path: 'menu',
		component: MenuComponent,
		canActivate: [restaurantGuard],
	},
	{
		path: 'contact',
		component: ContactComponent,
		canActivate: [restaurantGuard],
	},
	{
		path: 'order',
		component: OrderComponent,
		canActivate: [restaurantGuard],
		children: [
			{
				path: '',
				component: OrderFoodComponent,
			},
			{
				path: 'customer',
				component: OrderFormComponent,
			},
		],
	},
	{
		path: 'reservation',
		component: ReservationComponent,
		canActivate: [restaurantGuard],
		providers: [ReservationDraftStore],
		children: [
			{
				path: '',
				component: DateReservationComponent,
			},
			{
				path: 'customer',
				component: CustomerReservationComponent,
				canActivate: [reservationGuard],
			},
		],
	},
	{
		path: 'news',
		component: NewsComponent,
		canActivate: [restaurantGuard],
		children: [
			{
				path: ':id',
				component: NewsInfoComponent,
			},
			{
				path: '',
				component: NewsFeedComponent,
			},
		],
	},
	{
		path: 'login',
		component: LoginPageComponent,
		canActivate: [unauthenticatedGuard],
	},
	{
		path: 'admin',
		canMatch: [loggedInGuard],
		loadChildren: () => import('./worker-pages/worker.routes').then((file) => file.workerRoutes),
	},
	...(environment.production
		? []
		: [
				{
					path: 'styleguide',
					loadComponent: () =>
						import('./styleguide/styleguide.component').then((file) => file.StyleguideComponent),
				},
			]),
	{
		path: '**',
		component: PageNotFoundComponent,
	},
];
