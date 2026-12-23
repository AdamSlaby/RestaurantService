import { Component, input, output } from '@angular/core';

import { TranslatePipe } from '@ngx-translate/core';

import { MessageTextPipe } from '../../i18n/message-text.pipe';

/** The body of a yes/no dialog: the question, Tak and Anuluj, and the error of a refused confirmation. */
@Component({
	selector: 'app-confirm-dialog',
	templateUrl: './confirm-dialog.component.html',
	styleUrls: ['./confirm-dialog.component.scss'],
	imports: [MessageTextPipe, TranslatePipe],
})
export class ConfirmDialogComponent {
	public readonly question = input.required<string>();
	public readonly error = input<string | null>(null);
	public readonly confirmed = output();
	public readonly cancelled = output();
	public readonly dismissed = output();
}
