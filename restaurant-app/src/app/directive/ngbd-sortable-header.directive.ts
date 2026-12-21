import { Directive, Input, input, output } from '@angular/core';

import { SortDirection } from '../model/sort-direction';
import { SortEvent } from '../model/sort-event';

@Directive({
	selector: 'th[appSortable]',
	host: {
		tabindex: '0',
		'[class.asc]': 'direction === sortDirection.ASC',
		'[class.desc]': 'direction === sortDirection.DESC',
		'[attr.aria-sort]': 'ariaSort',
		'(click)': 'rotate()',
		'(keydown.enter)': 'rotate()',
		'(keydown.space)': '$event.preventDefault(); rotate()',
	},
})
export class NgbdSortableHeaderDirective {
	protected sortDirection = SortDirection;
	public readonly appSortable = input('');
	@Input() public direction: SortDirection = SortDirection.EMPTY;
	public readonly sort = output<SortEvent>();

	protected get ariaSort(): string {
		switch (this.direction) {
			case SortDirection.ASC:
				return 'ascending';
			case SortDirection.DESC:
				return 'descending';
			default:
				return 'none';
		}
	}

	protected rotate(): void {
		this.direction = this.changeDirection();
		this.sort.emit({ column: this.appSortable(), direction: this.direction });
	}

	private changeDirection(): SortDirection {
		if (this.direction === SortDirection.ASC) {
			return SortDirection.DESC;
		} else if (this.direction === SortDirection.DESC) {
			return SortDirection.EMPTY;
		} else {
			return SortDirection.ASC;
		}
	}
}
