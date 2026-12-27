import { Service } from '@angular/core';

import { NgbDateAdapter, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';

/** Lets a datepicker's field hold a `Temporal.PlainDate`; text that is no date, which the field holds as typed, is no day. */
@Service({ autoProvided: false })
export class NgbPlainDateAdapter extends NgbDateAdapter<Temporal.PlainDate> {
	public fromModel(value: Temporal.PlainDate | string | null): NgbDateStruct | null {
		return value instanceof Temporal.PlainDate ? { year: value.year, month: value.month, day: value.day } : null;
	}

	public toModel(date: NgbDateStruct | null): Temporal.PlainDate | null {
		return date ? Temporal.PlainDate.from(date) : null;
	}
}
