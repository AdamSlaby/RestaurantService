import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faArrowDown, faArrowUp } from '@fortawesome/free-solid-svg-icons';

import { SortDirection } from '../../model/sort-direction';
import { SortEvent } from '../../model/sort-event';

/** A table column header that sorts by its column: each click goes ascending, descending, unsorted. */
@Component({
	selector: 'th[appSortable]',
	templateUrl: './sortable-header.component.html',
	styleUrls: ['./sortable-header.component.scss'],
	host: {
		tabindex: '0',
		'[attr.aria-sort]': 'ariaSort()',
		'(click)': 'rotate()',
		'(keydown.enter)': 'rotate()',
		'(keydown.space)': '$event.preventDefault(); rotate()',
	},
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [FaIconComponent],
})
export class SortableHeaderComponent {
	public readonly appSortable = input('');
	public readonly direction = signal(SortDirection.EMPTY);
	public readonly sort = output<SortEvent>();
	protected readonly sortDirection = SortDirection;
	protected readonly faArrowUp = faArrowUp;
	protected readonly faArrowDown = faArrowDown;

	protected readonly ariaSort = computed((): string => {
		switch (this.direction()) {
			case SortDirection.ASC:
				return 'ascending';
			case SortDirection.DESC:
				return 'descending';
			default:
				return 'none';
		}
	});

	protected rotate(): void {
		this.direction.set(this.nextDirection());
		this.sort.emit({ column: this.appSortable(), direction: this.direction() });
	}

	private nextDirection(): SortDirection {
		if (this.direction() === SortDirection.ASC) {
			return SortDirection.DESC;
		} else if (this.direction() === SortDirection.DESC) {
			return SortDirection.EMPTY;
		} else {
			return SortDirection.ASC;
		}
	}
}
