import { Component, input, output } from '@angular/core';

import { TranslatePipe } from '@ngx-translate/core';

import { BusyDirective } from '../../directive/busy.directive';

/** The body of a yes/no dialog: the question, Tak and Anuluj, and the error of a refused confirmation. */
@Component({
	selector: 'app-confirm-dialog',
	templateUrl: './confirm-dialog.component.html',
	styleUrls: ['./confirm-dialog.component.scss'],
	imports: [BusyDirective, TranslatePipe],
})
export class ConfirmDialogComponent {
	public readonly question = input.required<string>();
	public readonly error = input<string | null>(null);
	/** True while the confirmed action runs. */
	public readonly busy = input(false);
	public readonly confirmed = output();
	public readonly cancelled = output();
	public readonly dismissed = output();
}
