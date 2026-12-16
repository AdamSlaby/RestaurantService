import {Directive, EventEmitter, Input, Output} from '@angular/core';
import {SortDirection} from "../model/sort-direction";
import {SortEvent} from "../model/sort-event";

@Directive({
    selector: 'th[sortable]',
    host: {
        'tabindex': '0',
        '[class.asc]': 'direction === sortDirection.ASC',
        '[class.desc]': 'direction === sortDirection.DESC',
        '[attr.aria-sort]': 'ariaSort',
        '(click)': 'rotate()',
        '(keydown.enter)': 'rotate()',
        '(keydown.space)': '$event.preventDefault(); rotate()'
    },
    standalone: false
})
export class NgbdSortableHeaderDirective {
  sortDirection = SortDirection;
  @Input() sortable: string = '';
  @Input() direction: SortDirection = SortDirection.EMPTY;
  @Output() sort = new EventEmitter<SortEvent>();

  get ariaSort(): string {
    switch (this.direction) {
      case SortDirection.ASC: return 'ascending';
      case SortDirection.DESC: return 'descending';
      default: return 'none';
    }
  }

  rotate() {
    this.direction = this.changeDirection();
    this.sort.emit({column: this.sortable, direction: this.direction});
  }

  changeDirection(): SortDirection {
    if (this.direction === SortDirection.ASC)
      return SortDirection.DESC;
    else if (this.direction === SortDirection.DESC)
      return SortDirection.EMPTY;
    else
      return SortDirection.ASC;
  }
}
