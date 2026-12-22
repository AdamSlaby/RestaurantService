import '@angular/common/locales/global/pl';
import { HttpInterceptorFn, provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { ApplicationConfig, inject, LOCALE_ID, provideAppInitializer } from '@angular/core';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideRouter, withAutoCleanupInjectors, withInMemoryScrolling } from '@angular/router';

import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { routes } from './app.routes';
import { LANGUAGES, LanguageService } from './i18n/language.service';
import { UnknownKeyHandler } from './i18n/unknown-key.handler';
import { acceptLanguageInterceptor } from './interceptor/accept-language.interceptor';
import { authTokenInterceptor } from './interceptor/auth-token.interceptor';
import { errorNotificationInterceptor } from './interceptor/error-notification.interceptor';
import { tokenExpirationInterceptor } from './interceptor/token-expiration.interceptor';

export const appInterceptors: HttpInterceptorFn[] = [
	acceptLanguageInterceptor,
	authTokenInterceptor,
	tokenExpirationInterceptor,
	errorNotificationInterceptor,
];

export const appConfig: ApplicationConfig = {
	providers: [
		provideRouter(
			routes,
			withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
			withAutoCleanupInjectors(),
		),
		provideHttpClient(withXhr(), withInterceptors(appInterceptors)),
		{ provide: LOCALE_ID, useValue: 'pl-PL' },
		provideAnimations(),
		provideTranslateService({
			fallbackLang: LANGUAGES[0],
			missingTranslationHandler: UnknownKeyHandler,
			loader: provideTranslateHttpLoader({ prefix: '/assets/i18n/', suffix: '.json', useHttpBackend: true }),
		}),
		provideAppInitializer(() => inject(LanguageService).load()),
	],
};
