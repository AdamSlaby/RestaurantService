import { CommonModule } from '@angular/common';
import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { LOCALE_ID, NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';

import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { FullCalendarModule } from '@fullcalendar/angular';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { NgxChartsModule } from '@swimlane/ngx-charts';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { NgbdSortableHeaderDirective } from './directive/ngbd-sortable-header.directive';
import { TokenExpirationInterceptor } from './interceptor/token-expiration.interceptor';
import { BankAccountPipe } from './pipe/bank-account.pipe';
import { DayPipe } from './pipe/day.pipe';
import { MonthPipe } from './pipe/month.pipe';
import { PhonePipe } from './pipe/phone.pipe';
import { ZonedTimePipe } from './pipe/zoned-time.pipe';
import { BasketService } from './service/basket.service';
import '@angular/common/locales/global/pl';

import { FooterComponent } from './user-pages/common/footer/footer.component';
import { HeaderComponent } from './user-pages/common/header/header.component';
import { PageNotFoundComponent } from './user-pages/common/page-not-found/page-not-found.component';
import { TopicImageComponent } from './user-pages/common/topic-image/topic-image.component';
import { ContactComponent } from './user-pages/contact/contact.component';
import { MainPageComponent } from './user-pages/main-page/main-page.component';
import { DishListComponent } from './user-pages/menu-page/dish-list/dish-list.component';
import { MenuComponent } from './user-pages/menu-page/menu/menu.component';
import { NewsFeedComponent } from './user-pages/news-page/news-feed/news-feed.component';
import { NewsInfoComponent } from './user-pages/news-page/news-info/news-info.component';
import { NewsComponent } from './user-pages/news-page/news/news.component';
import { BasketComponent } from './user-pages/order-page/basket/basket.component';
import { OrderFoodComponent } from './user-pages/order-page/order-food/order-food.component';
import { OrderFormComponent } from './user-pages/order-page/order-form/order-form.component';
import { OrderListComponent } from './user-pages/order-page/order-list/order-list.component';
import { OrderComponent } from './user-pages/order-page/order/order.component';
import { CustomerReservationComponent } from './user-pages/reservation-page/customer-reservation/customer-reservation.component';
import { DateReservationComponent } from './user-pages/reservation-page/date-reservation/date-reservation.component';
import { ReservationComponent } from './user-pages/reservation-page/reservation/reservation.component';
import { RestaurantPageComponent } from './user-pages/restaurant-page/restaurant-page.component';
import { DashboardComponent } from './worker-pages/dashboard/dashboard.component';
import { EmployeeInfoComponent } from './worker-pages/employee-info/employee-info.component';
import { EmployeesPageComponent } from './worker-pages/employees-page/employees-page.component';
import { InvoiceFormComponent } from './worker-pages/invoice-page/invoice-form/invoice-form.component';
import { InvoicesComponent } from './worker-pages/invoice-page/invoices/invoices.component';
import { LoginPageComponent } from './worker-pages/login-page/login-page.component';
import { MainNavComponent } from './worker-pages/main-nav/main-nav.component';
import { MenuPageComponent } from './worker-pages/menu-page/menu-page.component';
import { NewsFormComponent } from './worker-pages/news-form/news-form.component';
import { NewsPageComponent } from './worker-pages/news-page/news-page.component';
import { OrderInfoComponent } from './worker-pages/order-info/order-info.component';
import { OrderPageComponent } from './worker-pages/order-page/order-page.component';
import { ReservationsComponent } from './worker-pages/reservations/reservations.component';
import { RestaurantComponent } from './worker-pages/restaurant/restaurant.component';
import { StatisticComponent } from './worker-pages/statistic/statistic.component';
import { StatisticsPageComponent } from './worker-pages/statistics-page/statistics-page.component';
import { SupplyPageComponent } from './worker-pages/supply-page/supply-page.component';

@NgModule({
	declarations: [
		AppComponent,
		HeaderComponent,
		FooterComponent,
		PageNotFoundComponent,
		MainPageComponent,
		NewsComponent,
		NewsInfoComponent,
		NewsFeedComponent,
		MenuComponent,
		DishListComponent,
		ContactComponent,
		TopicImageComponent,
		ReservationComponent,
		DateReservationComponent,
		CustomerReservationComponent,
		OrderComponent,
		OrderFoodComponent,
		OrderListComponent,
		BasketComponent,
		OrderFormComponent,
		PhonePipe,
		DayPipe,
		RestaurantPageComponent,
		LoginPageComponent,
		MainNavComponent,
		DashboardComponent,
		EmployeesPageComponent,
		NgbdSortableHeaderDirective,
		BankAccountPipe,
		EmployeeInfoComponent,
		NewsPageComponent,
		NewsFormComponent,
		MenuPageComponent,
		OrderPageComponent,
		OrderInfoComponent,
		SupplyPageComponent,
		RestaurantComponent,
		StatisticsPageComponent,
		MonthPipe,
		ZonedTimePipe,
		StatisticComponent,
		InvoicesComponent,
		InvoiceFormComponent,
		ReservationsComponent,
	],
	imports: [
		BrowserModule,
		BrowserAnimationsModule,
		AppRoutingModule,
		NgbModule,
		CommonModule,
		ReactiveFormsModule,
		FontAwesomeModule,
		FormsModule,
		NgxChartsModule,
		FullCalendarModule,
	],
	providers: [
		{ provide: LOCALE_ID, useValue: 'pl-PL' },
		BasketService,
		{ provide: HTTP_INTERCEPTORS, useClass: TokenExpirationInterceptor, multi: true },
		provideHttpClient(withXhr(), withInterceptorsFromDi()),
	],
	bootstrap: [AppComponent],
})
export class AppModule {}
