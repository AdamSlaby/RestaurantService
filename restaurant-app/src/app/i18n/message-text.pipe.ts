import { inject, Pipe, PipeTransform } from '@angular/core';
import { ValidationError } from '@angular/forms/signals';

import { TranslatePipe, TranslateService } from '@ngx-translate/core';

/**
 * A message's text, from a form or from a store: the text of a known key, otherwise the message as it is. Our own
 * messages are keys; the backend still sends sentences, which stay readable. Once it sends keys, the `translate`
 * pipe replaces this one. Built on the `translate` pipe, so it is impure in the same cheap way: one cached signal
 * per message, read again on each check.
 */
@Pipe({ name: 'messageText', pure: false })
export class MessageTextPipe implements PipeTransform {
	private readonly translateService = inject(TranslateService);
	private readonly translatePipe = new TranslatePipe();

	public transform(message: ValidationError | string | null | undefined): string {
		const text = typeof message === 'string' ? message : (message?.message ?? '');

		return this.translateService.hasTranslationKey(text) ? String(this.translatePipe.transform(text)) : text;
	}
}
