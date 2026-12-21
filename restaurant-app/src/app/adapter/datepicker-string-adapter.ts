import { Service } from '@angular/core';

import { NgbDateAdapter, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';

import { DateUtility } from '../utility/date-utility';

@Service({ autoProvided: false })
export class NgbDateToStringAdapter extends NgbDateAdapter<string> {
	public fromModel(value: string | null): NgbDateStruct | null {
		if (!value) {
			return null;
		}

		return DateUtility.calendarDayOf(value);
	}

	public toModel(date: NgbDateStruct | null): string | null {
		return date ? DateUtility.mapNgbDateStructToDateString(date) : null;
	}
}
