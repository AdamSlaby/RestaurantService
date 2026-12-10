import {Injectable} from '@angular/core';
import {NgbCalendarGregorian, NgbDate, NgbDateStruct} from '@ng-bootstrap/ng-bootstrap';

/** ng-bootstrap's calendar with a fixed "today", so pages built on it do not depend on the real date. */
@Injectable()
export class FixedCalendar extends NgbCalendarGregorian {
  constructor(private readonly today: NgbDateStruct) {
    super();
  }

  override getToday(): NgbDate {
    return new NgbDate(this.today.year, this.today.month, this.today.day);
  }
}
