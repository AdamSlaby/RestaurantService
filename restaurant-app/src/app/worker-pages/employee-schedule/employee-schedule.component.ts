import { Component, ChangeDetectionStrategy, effect, inject, input, viewChild, TemplateRef } from '@angular/core';
import { UntypedFormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';

import { FullCalendarComponent, FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, EventInput } from '@fullcalendar/core';
import plLocale from '@fullcalendar/core/locales/pl';
import timeGridPlugin from '@fullcalendar/timegrid';
import {
	NgbCalendar,
	NgbModal,
	NgbTimeStruct,
	NgbInputDatepicker,
	NgbTimepicker,
	NgbActiveModal,
} from '@ng-bootstrap/ng-bootstrap';

import { Schedule } from '../../model/schedule/schedule';
import { ScheduleInfo } from '../../model/schedule/schedule-info';
import { ScheduleUpdate } from '../../model/schedule/schedule-update';
import { EmployeeService } from '../../service/employee.service';
import { DateUtility } from '../../utility/date-utility';
import { ErrorUtility } from '../../utility/error-utility';
import { minDateValidator } from '../../validators/min-date-validator';

/** An employee's shifts in a week calendar, with the dialog that adds or edits a shift. */
@Component({
	selector: 'app-employee-schedule',
	templateUrl: './employee-schedule.component.html',
	styleUrls: ['./employee-schedule.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [ReactiveFormsModule, NgbInputDatepicker, NgbTimepicker, FullCalendarModule],
})
export class EmployeeScheduleComponent {
	private modalService = inject(NgbModal);
	private fb = inject(UntypedFormBuilder);
	private calendar = inject(NgbCalendar);
	private employeeService = inject(EmployeeService);

	private readonly eventForm = viewChild<TemplateRef<unknown>>('eventForm');
	readonly calendarComponent = viewChild.required<FullCalendarComponent>('calendar');
	readonly employeeId = input.required<number>();
	/** The employee's shifts as loaded with the employee; the calendar shows them again whenever they change. */
	readonly shifts = input.required<ScheduleInfo[]>();

	editScheduleId?: string;
	scheduleErrors: Map<string, string> = new Map<string, string>();
	scheduleSaveError: string | null = null;
	startDate = this.calendar.getToday();

	constructor() {
		this.showShiftsInCalendar();
	}
	calendarOptions: CalendarOptions = {
		plugins: [timeGridPlugin],
		locale: plLocale,
		initialView: 'timeGridWeek',
		slotMinTime: '07:00:00',
		slotMaxTime: '23:00:00',
		allDaySlot: false,
		displayEventTime: true,
		events: [],
		customButtons: {
			addEventButton: {
				text: 'Dodaj godziny pracy',
				click: () => {
					this.openNewShift();
				},
			},
		},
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
					'<button type="button" class="editBtn ms-md-4 position-relative" id="edit-' +
					event.event.id +
					'"' +
					' aria-label="Edytuj godziny pracy: ' +
					event.timeText +
					'"></button>' +
					'<button type="button" class="removeBtn ms-md-1 position-relative" id="remove-' +
					event.event.id +
					'"' +
					' aria-label="Usuń godziny pracy: ' +
					event.timeText +
					'"></button>' +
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
	scheduleForm = this.fb.group({
		startShiftDate: ['', [Validators.required, minDateValidator(this.calendar)]],
		startShiftTime: ['', [Validators.required]],
		endShiftTime: ['', [Validators.required]],
	});

	get fs() {
		return this.scheduleForm.controls;
	}

	openNewShift() {
		this.editScheduleId = undefined;
		this.scheduleForm.reset({ startShiftDate: '', startShiftTime: '', endShiftTime: '' });
		this.openShiftDialog();
	}

	private openShiftDialog() {
		this.scheduleErrors.clear();
		this.scheduleSaveError = null;
		this.modalService.open(this.eventForm(), {});
	}

	onScheduleFormSubmit(modal: NgbActiveModal, scheduleId?: string) {
		this.scheduleErrors.clear();
		this.scheduleSaveError = null;

		if (this.editScheduleId && scheduleId) {
			const schedule: ScheduleUpdate = {
				id: scheduleId,
				startShift: DateUtility.wallClockAsUtc(
					this.scheduleForm.get('startShiftDate')?.value,
					this.scheduleForm.get('startShiftTime')?.value,
				),
				endShift: DateUtility.wallClockAsUtc(
					this.scheduleForm.get('startShiftDate')?.value,
					this.scheduleForm.get('endShiftTime')?.value,
				),
			};

			this.editScheduleFromCalendar(schedule, this.editScheduleId, modal);
		} else {
			const schedule: Schedule = {
				employeeId: this.employeeId(),
				startShift: DateUtility.wallClockAsUtc(
					this.scheduleForm.get('startShiftDate')?.value,
					this.scheduleForm.get('startShiftTime')?.value,
				),
				endShift: DateUtility.wallClockAsUtc(
					this.scheduleForm.get('startShiftDate')?.value,
					this.scheduleForm.get('endShiftTime')?.value,
				),
			};

			this.addSchedule(schedule, modal);
		}
	}

	editScheduleFromCalendar(schedule: ScheduleUpdate, id: string, modal: NgbActiveModal) {
		this.scheduleErrors.clear();
		this.employeeService.updateEmployeeSchedule(schedule).subscribe(
			(data) => {
				const events = this.calendarOptions.events as EventInput[];

				events.splice(events.indexOf(events.filter((el) => el.id === id)[0]), 1);
				events.push({
					id: id,
					start: new Date(data.startShift),
					end: new Date(data.endShift),
				});
				this.calendarOptions.events = Object.assign([], events);
				this.editScheduleId = undefined;
				modal.close();
			},
			(error) => {
				this.scheduleErrors = ErrorUtility.fieldErrors(error);
				this.scheduleSaveError = this.scheduleErrors.size > 0 ? null : 'Nie udało się zapisać godzin pracy.';
				this.scheduleForm.markAsPristine();
			},
		);
	}

	addScheduleTocalendar(schedule: ScheduleInfo, id: number) {
		const events = this.calendarOptions.events as object[];

		events.push({
			id: id.toString(),
			start: schedule.startShift,
			end: schedule.endShift,
		});
		this.calendarOptions.events = Object.assign([], events);
	}

	addSchedule(schedule: Schedule, modal: NgbActiveModal) {
		this.scheduleErrors.clear();
		this.employeeService.addScheduleForEmployee(schedule).subscribe(
			(data) => {
				data.startShift = new Date(data.startShift);
				data.endShift = new Date(data.endShift);
				this.addScheduleTocalendar(data, data.id);
				modal.close();
			},
			(error) => {
				this.scheduleErrors = ErrorUtility.fieldErrors(error);
				this.scheduleSaveError = this.scheduleErrors.size > 0 ? null : 'Nie udało się zapisać godzin pracy.';
				this.scheduleForm.markAsPristine();
			},
		);
	}

	removeEvent(htmlElement: Element) {
		const id = htmlElement.id.split('-')[1];

		this.employeeService.removeEmployeeSchedule(id).subscribe(
			() => {
				this.calendarComponent().getApi().getEventById(id)?.remove();

				const events = this.calendarOptions.events as EventInput[];
				const index = events.indexOf(events.filter((el) => el.id === id)[0], 0);

				events.splice(index, 1);
				this.calendarOptions.events = events;
			},
			() => undefined,
		);
	}

	editEvent(htmlElement: Element) {
		const id = htmlElement.id.split('-')[1];
		const event = this.calendarComponent().getApi().getEventById(id);

		if (event?.start) {
			const startDate = DateUtility.localDayOf(event.start);

			this.scheduleForm.get('startShiftDate')?.setValue(startDate);
		}

		if (event?.start && event?.end) {
			const startTime: NgbTimeStruct = {
				hour: event?.start?.getHours(),
				minute: event?.start?.getMinutes(),
				second: event?.start?.getSeconds(),
			};

			this.scheduleForm.get('startShiftTime')?.setValue(startTime);

			const endTime: NgbTimeStruct = {
				hour: event?.end?.getHours(),
				minute: event?.end?.getMinutes(),
				second: event?.end?.getSeconds(),
			};

			this.scheduleForm.get('endShiftTime')?.setValue(endTime);
		}

		this.editScheduleId = id;
		this.openShiftDialog();
	}

	private showShiftsInCalendar(): void {
		effect(() => {
			const shifts = this.shifts();

			this.calendarOptions.events = [];

			for (const schedule of shifts) {
				this.addScheduleTocalendar(schedule, schedule.id);
			}
		});
	}
}
