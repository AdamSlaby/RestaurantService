import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';

import { Observable } from 'rxjs';

import { publicRequest } from '../interceptor/public-request';
import { errorsShownByPage, loadRequest } from '../interceptor/request-kind';
import { Credentials } from '../model/credentials';
import { Employee } from '../model/employee/employee';
import { EmployeeFilters } from '../model/employee/employee-filters';
import { EmployeeInfo } from '../model/employee/employee-info';
import { EmployeeListView } from '../model/employee/employee-list-view';
import { LoginResponse } from '../model/login-response';
import { LogoutRequest } from '../model/logout-request';
import { Schedule } from '../model/schedule/schedule';
import { ScheduleInfo } from '../model/schedule/schedule-info';
import { ScheduleUpdate } from '../model/schedule/schedule-update';
import { WorkstationListView } from '../model/workstation/workstation-list-view';
import { SessionStore } from '../store/session.store';
import { API_URL } from './api-url';

@Service()
export class EmployeeService {
	private session = inject(SessionStore);
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/employee`;
	private GET_EMPLOYEES = `${this.COMMON_URL}/list`;
	private GET_EMPLOYEE_INFO = `${this.COMMON_URL}/info/`;
	private ADD_SCHEDULE_FOR_EMPLOYEE = `${this.COMMON_URL}/schedule/new`;
	private LOGIN = `${this.COMMON_URL}/login`;
	private LOGOUT = `${this.COMMON_URL}/logout`;
	private ADD_EMPLOYEE = `${this.COMMON_URL}/`;
	private UPDATE_EMPLOYEE_SCHEDULE = `${this.COMMON_URL}/schedule`;
	private UPDATE_EMPLOYEE = `${this.COMMON_URL}/`;
	private DISMISS_EMPLOYEE = `${this.COMMON_URL}/dismiss/`;
	private REMOVE_EMPLOYEE_SCHEDULE = `${this.COMMON_URL}/schedule/`;
	private GET_WORKSTATIONS = `${this.COMMON_URL}/workstation`;

	public getEmployees(filter: EmployeeFilters): Observable<EmployeeListView> {
		return this.http.post<EmployeeListView>(this.GET_EMPLOYEES, filter, { context: loadRequest() });
	}

	public getEmployeeInfo(employeeId: number): Observable<EmployeeInfo> {
		return this.http.get<EmployeeInfo>(this.GET_EMPLOYEE_INFO + employeeId);
	}

	public addScheduleForEmployee(schedule: Schedule): Observable<ScheduleInfo> {
		return this.http.post<ScheduleInfo>(this.ADD_SCHEDULE_FOR_EMPLOYEE, schedule, { context: errorsShownByPage() });
	}

	public login(credentials: Credentials): Observable<LoginResponse> {
		return this.http.post<LoginResponse>(this.LOGIN, credentials, { context: publicRequest() });
	}

	public logout(): Observable<void> {
		const logoutRequest: LogoutRequest = {
			refreshToken: this.session.refreshToken(),
		};

		return this.http.post<void>(this.LOGOUT, logoutRequest, { context: errorsShownByPage() });
	}

	public addEmployee(employee: Employee): Observable<Credentials> {
		return this.http.post<Credentials>(this.ADD_EMPLOYEE, employee);
	}

	public updateEmployeeSchedule(schedule: ScheduleUpdate): Observable<ScheduleInfo> {
		return this.http.put<ScheduleInfo>(this.UPDATE_EMPLOYEE_SCHEDULE, schedule, { context: errorsShownByPage() });
	}

	public updateEmployee(employee: Employee, employeeId: number): Observable<void> {
		return this.http.put<void>(this.UPDATE_EMPLOYEE + employeeId, employee);
	}

	public dismissEmployee(employeeId: number): Observable<void> {
		return this.http.delete<void>(this.DISMISS_EMPLOYEE + employeeId, { context: errorsShownByPage() });
	}

	public removeEmployeeSchedule(scheduleId: string): Observable<void> {
		return this.http.delete<void>(this.REMOVE_EMPLOYEE_SCHEDULE + scheduleId);
	}

	public getWorkstations(): Observable<WorkstationListView[]> {
		return this.http.get<WorkstationListView[]>(this.GET_WORKSTATIONS);
	}
}
