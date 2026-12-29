import { Component, computed, inject, input, signal, viewChild, TemplateRef } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';

import { faPenToSquare, faXmark, IconDefinition } from '@fortawesome/free-solid-svg-icons';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions } from '@fullcalendar/core';
import timeGridPlugin from '@fullcalendar/timegrid';
import {
	NgbCalendar,
	NgbDateStruct,
	NgbModal,
	NgbTimeStruct,
	NgbInputDatepicker,
	NgbTimepicker,
	NgbModalRef,
} from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

import { BusyDirective } from '../../directive/busy.directive';
import { notBeforeToday } from '../../forms/rules';
import { serverErrors } from '../../forms/server-errors';
import { hasVisibleErrors } from '../../forms/visible-errors';
import { LanguageService } from '../../i18n/language.service';
import { LANGUAGE_SETTINGS } from '../../i18n/languages';
import { translatedText } from '../../i18n/translated-text';
import { Schedule } from '../../model/schedule/schedule';
import { ScheduleInfo } from '../../model/schedule/schedule-info';
import { ScheduleUpdate } from '../../model/schedule/schedule-update';
import { CalendarToggleComponent } from '../../shared/calendar-toggle/calendar-toggle.component';
import { FieldErrorsComponent } from '../../shared/field-errors/field-errors.component';
import { EmployeeScheduleStore } from './employee-schedule.store';

/** A shift as the dialog edits it: its day and its start and end on that day. */
interface ShiftDraft {
	startShiftDate: NgbDateStruct | null;
	startShiftTime: NgbTimeStruct | null;
	endShiftTime: NgbTimeStruct | null;
}

const NO_SHIFT: ShiftDraft = { startShiftDate: null, startShiftTime: null, endShiftTime: null };

/** An icon as HTML text, for the calendar's events, which Angular does not render. */
function iconHtml({ icon: [width, height, , , path] }: IconDefinition): string {
	return (
		`<svg class="d-block" width="16" height="16" viewBox="0 0 ${width} ${height}" fill="currentColor" aria-hidden="true">` +
		`<path d="${path.toString()}"/></svg>`
	);
}

/** An employee's shifts in a week calendar, with the dialog that adds or edits a shift. */
@Component({
	selector: 'app-employee-schedule',
	templateUrl: './employee-schedule.component.html',
	styleUrls: ['./employee-schedule.component.scss'],
	providers: [EmployeeScheduleStore],
	imports: [
		BusyDirective,
		TranslatePipe,
		FieldErrorsComponent,
		CalendarToggleComponent,
		FormRoot,
		FormField,
		NgbInputDatepicker,
		NgbTimepicker,
		FullCalendarModule,
	],
})
export class EmployeeScheduleComponent {
	protected readonly store = inject(EmployeeScheduleStore);
	protected readonly hasVisibleErrors = hasVisibleErrors;
	private modalService = inject(NgbModal);
	private calendar = inject(NgbCalendar);
	private readonly translate = inject(TranslateService);
	private readonly language = inject(LanguageService).language;

	private readonly eventForm = viewChild<TemplateRef<unknown>>('eventForm');
	public readonly employeeId = input.required<number>();
	/** The employee's shifts as loaded with the employee; the calendar shows them again whenever they change. */
	public readonly shifts = input.required<ScheduleInfo[]>();

	/** The shift the dialog changes; undefined while it adds a new one. */
	protected readonly editScheduleId = signal<string | undefined>(undefined);
	protected startDate = this.calendar.getToday();

	/** The calendar's settings and buttons; the events come from the store. */
	private readonly calendarSettings: CalendarOptions = {
		plugins: [timeGridPlugin],
		initialView: 'timeGridWeek',
		slotMinTime: '07:00:00',
		slotMaxTime: '23:00:00',
		allDaySlot: false,
		displayEventTime: true,
		headerToolbar: {
			center: 'addEventButton',
		},
		eventContent: (event) => {
			return {
				html:
					'<div class="d-block d-md-flex">' +
					'<span class="position-relative" style="font-size: 16px;">' +
					event.timeText +
					'</span>' +
					'<button type="button" class="icon-button ms-md-auto position-relative" id="edit-' +
					event.event.id +
					'"' +
					' aria-label="' +
					this.translate.instant('employees.schedule.editShiftLabel', { time: event.timeText }) +
					'">' +
					iconHtml(faPenToSquare) +
					'</button>' +
					'<button type="button" class="icon-button ms-md-1 position-relative" id="remove-' +
					event.event.id +
					'"' +
					' aria-label="' +
					this.translate.instant('employees.schedule.removeShiftLabel', { time: event.timeText }) +
					'">' +
					iconHtml(faXmark) +
					'</button>' +
					'</div>',
			};
		},
		eventDidMount: (event) => {
			const editBtn = event.el.children[0].children[0].children[1];

			editBtn.addEventListener('click', this.editEvent.bind(this, editBtn));

			const removeBtn = event.el.children[0].children[0].children[2];

			removeBtn.addEventListener('click', this.removeEvent.bind(this, removeBtn));
		},
	};
	private readonly addShiftText = translatedText('employees.schedule.addShift');
	/** The settings with the button's text and the events; a language change draws the calendar again. */
	protected readonly calendarOptions = computed((): CalendarOptions => ({
		...this.calendarSettings,
		locale: LANGUAGE_SETTINGS[this.language()].calendar,
		customButtons: {
			addEventButton: {
				text: this.addShiftText(),
				click: (): void => {
					this.openNewShift();
				},
			},
		},
		events: this.store.events(),
	}));
	private dialog: NgbModalRef | null = null;
	private readonly shift = signal<ShiftDraft>(NO_SHIFT);
	protected readonly scheduleForm = form(
		this.shift,
		(path) => {
			required(path.startShiftDate, { message: 'employees.schedule.dialog.startDate.required' });
			notBeforeToday(path.startShiftDate, this.calendar, 'employees.schedule.dialog.startDate.notPast');
			required(path.startShiftTime, { message: 'employees.schedule.dialog.startTime.required' });
			required(path.endShiftTime, { message: 'employees.schedule.dialog.endTime.required' });
		},
		{
			submission: {
				action: async (field) => {
					const { startShiftDate, startShiftTime, endShiftTime } = field().value();

					if (!startShiftDate || !startShiftTime || !endShiftTime) {
						return undefined;
					}

					const scheduleId = this.editScheduleId();
					const day = Temporal.PlainDate.from(startShiftDate);
					const startShift = day.toPlainDateTime(startShiftTime);
					const endShift = day.toPlainDateTime(endShiftTime);
					const saved = scheduleId
						? await this.store.change({ id: scheduleId, startShift, endShift } satisfies ScheduleUpdate)
						: await this.store.add({
								employeeId: this.employeeId(),
								startShift,
								endShift,
							} satisfies Schedule);

					if (saved) {
						this.editScheduleId.set(undefined);
						this.dialog?.close();

						return undefined;
					}

					return serverErrors(
						this.store.errors(),
						{
							startShift: field.startShiftTime,
							endShift: field.endShiftTime,
						},
						field,
					);
				},
				onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
			},
		},
	);

	constructor() {
		this.store.follow(this.shifts);
	}

	private openNewShift(): void {
		this.editScheduleId.set(undefined);
		this.scheduleForm().reset(NO_SHIFT);
		this.openShiftDialog();
	}

	private removeEvent(htmlElement: Element): void {
		void this.store.remove(htmlElement.id.split('-')[1]);
	}

	private editEvent(htmlElement: Element): void {
		const id = htmlElement.id.split('-')[1];
		const shift = this.store.shifts().find((candidate) => candidate.id.toString() === id);

		if (shift) {
			const { startShift: start, endShift: end } = shift;

			this.scheduleForm().reset({
				startShiftDate: { year: start.year, month: start.month, day: start.day },
				startShiftTime: { hour: start.hour, minute: start.minute, second: start.second },
				endShiftTime: { hour: end.hour, minute: end.minute, second: end.second },
			});
		}

		this.editScheduleId.set(id);
		this.openShiftDialog();
	}

	private openShiftDialog(): void {
		this.store.clearErrors();
		this.dialog = this.modalService.open(this.eventForm(), {});
	}
}
