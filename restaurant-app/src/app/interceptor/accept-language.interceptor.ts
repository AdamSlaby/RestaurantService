import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { LanguageService } from '../i18n/language.service';

/** Tells the backend which language the visitor reads, so its own texts can follow. */
export const acceptLanguageInterceptor: HttpInterceptorFn = (request, next) =>
	next(request.clone({ setHeaders: { 'Accept-Language': inject(LanguageService).language() } }));
