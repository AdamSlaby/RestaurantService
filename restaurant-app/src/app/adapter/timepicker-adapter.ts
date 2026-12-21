import { Service } from '@angular/core';

import { NgbTimeAdapter, NgbTimeStruct } from '@ng-bootstrap/ng-bootstrap';

import { DateUtility } from '../utility/date-utility';

@Service({ autoProvided: false })
export class NgbTimeDateAdapter extends NgbTimeAdapter<Date> {
	public fromModel(value: Date | null): NgbTimeStruct | null {
		if (!value) {
			return null;
		}

		return {
			hour: value.getUTCHours(),
			minute: value.getUTCMinutes(),
			second: value.getUTCSeconds(),
		} as NgbTimeStruct;
	}

	public toModel(time: NgbTimeStruct | null): Date | null {
		return time ? DateUtility.mapNgbTimeStructToDate(time) : null;
	}
}
