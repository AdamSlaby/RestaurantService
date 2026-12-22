import { inject, Pipe, PipeTransform } from '@angular/core';
import { ValidationError } from '@angular/forms/signals';

import { TranslatePipe, TranslateService } from '@ngx-translate/core';

/**
 * A form message's text: the text of a known key, otherwise the message as it is. While texts move to keys,
 * the forms not yet moved and the backend still give sentences, which stay readable. Built on the `translate`
 * pipe, so it is impure in the same cheap way: one cached signal per message, read again on each check.
 */
@Pipe({ name: 'messageText', pure: false })
export class MessageTextPipe implements PipeTransform {
	private readonly translateService = inject(TranslateService);
	private readonly translatePipe = new TranslatePipe();

	public transform(error: ValidationError): string {
		const message = error.message ?? '';

		return this.translateService.hasTranslationKey(message)
			? String(this.translatePipe.transform(message))
			: message;
	}
}
