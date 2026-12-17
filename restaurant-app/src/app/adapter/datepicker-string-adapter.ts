import { Injectable } from '@angular/core';

import { NgbDateAdapter, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';

import { DateUtility } from '../utility/date-utility';

@Injectable()
export class NgbDateToStringAdapter extends NgbDateAdapter<string> {
	fromModel(value: string | null): NgbDateStruct | null {
		if (!value) {
			return null;
		}

		return DateUtility.calendarDayOf(value);
	}

	toModel(date: NgbDateStruct | null): string | null {
		return date ? DateUtility.mapNgbDateStructToDateString(date) : null;
	}
}
