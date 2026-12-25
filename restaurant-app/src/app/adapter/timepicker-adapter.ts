import { Service } from '@angular/core';

import { NgbTimeAdapter, NgbTimeStruct } from '@ng-bootstrap/ng-bootstrap';

/** Lets a timepicker's field hold a `Temporal.PlainTime`. */
@Service({ autoProvided: false })
export class NgbPlainTimeAdapter extends NgbTimeAdapter<Temporal.PlainTime> {
	public fromModel(value: Temporal.PlainTime | null): NgbTimeStruct | null {
		return value ? { hour: value.hour, minute: value.minute, second: value.second } : null;
	}

	public toModel(time: NgbTimeStruct | null): Temporal.PlainTime | null {
		return time ? Temporal.PlainTime.from(time) : null;
	}
}
