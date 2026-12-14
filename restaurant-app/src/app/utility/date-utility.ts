import {NgbDateStruct, NgbTimeStruct} from "@ng-bootstrap/ng-bootstrap";

export class DateUtility {
  public static getUtcDAte(date: Date): number {
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes());
  }

  public static mapNgbTimeStructToDate(time: NgbTimeStruct): Date {
    let now = new Date();
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(),
      time.hour, time.minute, time.second));
  }

  /** Reads a backend time without a zone as UTC; a time naming its zone, or a Date, stays that moment. */
  public static parseAsUtc(value: string | Date): Date {
    if (value instanceof Date) {
      return value;
    }
    return new Date(/(Z|[+-]\d\d:?\d\d)$/.test(value) ? value : `${value}Z`);
  }

  public static mapNgbDateStructToDateString(date: NgbDateStruct): string {
    return new Date(Date.UTC(date.year, date.month - 1, date.day)).toUTCString();
  }
}
