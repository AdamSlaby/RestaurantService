import '@angular/common/locales/global/pl';
import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { ApplicationConfig, LOCALE_ID, provideZoneChangeDetection } from '@angular/core';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideRouter, withInMemoryScrolling } from '@angular/router';

import { routes } from './app.routes';
import { TokenExpirationInterceptor } from './interceptor/token-expiration.interceptor';
import { BasketService } from './service/basket.service';

export const appConfig: ApplicationConfig = {
	providers: [
		provideZoneChangeDetection(),
		provideRouter(
			routes,
			withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
		),
		provideHttpClient(withXhr(), withInterceptorsFromDi()),
		{ provide: HTTP_INTERCEPTORS, useClass: TokenExpirationInterceptor, multi: true },
		{ provide: LOCALE_ID, useValue: 'pl-PL' },
		provideAnimations(),
		BasketService,
	],
};
