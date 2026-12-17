import '@angular/common/locales/global/pl';
import { HttpInterceptorFn, provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { ApplicationConfig, LOCALE_ID, provideZoneChangeDetection } from '@angular/core';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideRouter, withInMemoryScrolling } from '@angular/router';

import { routes } from './app.routes';
import { authTokenInterceptor } from './interceptor/auth-token.interceptor';
import { errorNotificationInterceptor } from './interceptor/error-notification.interceptor';
import { tokenExpirationInterceptor } from './interceptor/token-expiration.interceptor';
import { BasketService } from './service/basket.service';

export const appInterceptors: HttpInterceptorFn[] = [
	authTokenInterceptor,
	tokenExpirationInterceptor,
	errorNotificationInterceptor,
];

export const appConfig: ApplicationConfig = {
	providers: [
		provideZoneChangeDetection(),
		provideRouter(
			routes,
			withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
		),
		provideHttpClient(withXhr(), withInterceptors(appInterceptors)),
		{ provide: LOCALE_ID, useValue: 'pl-PL' },
		provideAnimations(),
		BasketService,
	],
};
