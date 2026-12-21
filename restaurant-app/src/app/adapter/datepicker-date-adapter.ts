import { Service } from '@angular/core';

import { NgbDateAdapter, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';

import { DateUtility } from '../utility/date-utility';

@Service({ autoProvided: false })
export class NgbDateToDateAdapter extends NgbDateAdapter<Date> {
	public fromModel(value: Date | NgbDateStruct | null): NgbDateStruct | null {
		if (!value) {
			return null;
		}

		if (!(value instanceof Date)) {
			return value;
		}

		return DateUtility.calendarDayOf(value);
	}

	public toModel(date: NgbDateStruct | null): Date | null {
		return date ? DateUtility.utcMidnightOf(date) : null;
	}
}
