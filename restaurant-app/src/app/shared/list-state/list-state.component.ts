import { Component, input, output } from '@angular/core';

import { FaIconComponent, IconDefinition } from '@fortawesome/angular-fontawesome';
import { TranslatePipe } from '@ngx-translate/core';

import { ListState } from './list-state';

/** Stands under a list without rows: a spinner while it loads, then why it is empty. Compact without an icon. */
@Component({
	selector: 'app-list-state',
	templateUrl: './list-state.component.html',
	styleUrls: ['./list-state.component.scss'],
	imports: [FaIconComponent, TranslatePipe],
})
export class ListStateComponent {
	public readonly state = input.required<ListState>();
	public readonly icon = input<IconDefinition | null>(null);
	/** The message of a list with nothing in it. */
	public readonly empty = input.required<string>();
	/** The message of a list whose filters match nothing. */
	public readonly unmatched = input('');
	/** How to add the first item, under the `empty` message. */
	public readonly hint = input<string | null>(null);
	public readonly filtersCleared = output();
}
