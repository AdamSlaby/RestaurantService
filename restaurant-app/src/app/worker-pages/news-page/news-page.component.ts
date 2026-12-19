import { DatePipe } from '@angular/common';
import { Component, ChangeDetectionStrategy, inject, TemplateRef, viewChildren } from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faEye, faPenToSquare, faPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import {
	NgbDateAdapter,
	NgbActiveModal,
	NgbModal,
	NgbInputDatepicker,
	NgbPagination,
	NgbTooltip,
} from '@ng-bootstrap/ng-bootstrap';

import { NgbDateToDateAdapter } from 'src/app/adapter/datepicker-date-adapter';

import { NgbdSortableHeaderDirective } from '../../directive/ngbd-sortable-header.directive';
import { SortDirection } from '../../model/sort-direction';
import { SortEvent } from '../../model/sort-event';
import { HtmlUtility } from '../../utility/html-utility';
import { NewsFormComponent } from '../news-form/news-form.component';
import { NewsPageStore } from './news-page.store';

@Component({
	selector: 'app-news-page',
	templateUrl: './news-page.component.html',
	styleUrls: ['./news-page.component.scss'],
	providers: [{ provide: NgbDateAdapter, useClass: NgbDateToDateAdapter }, NewsPageStore],
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [
		ReactiveFormsModule,
		FormsModule,
		NgbInputDatepicker,
		FaIconComponent,
		NgbdSortableHeaderDirective,
		NgbTooltip,
		NgbPagination,
		NewsFormComponent,
		DatePipe,
	],
})
export class NewsPageComponent {
	protected readonly store = inject(NewsPageStore);
	private modalService = inject(NgbModal);

	readonly headers = viewChildren(NgbdSortableHeaderDirective);
	faPlus = faPlus;
	faEye = faEye;
	faPenToSquare = faPenToSquare;
	faXmark = faXmark;
	chosenNewsId?: string | null;
	chosenTitle?: string | null;
	chosenEmployeeId?: string | null;
	chosenDate?: Date | null;
	selectedNewsId!: number;
	showNewsDetails = false;

	open(content: TemplateRef<unknown>) {
		this.modalService.open(content, {});
	}

	filterNews() {
		this.store.search({
			newsId: this.chosenNewsId,
			employeeId: this.chosenEmployeeId,
			title: this.chosenTitle,
			date: this.chosenDate,
		});
	}

	resetFilters() {
		this.chosenNewsId = null;
		this.chosenEmployeeId = null;
		this.chosenTitle = null;
		this.chosenDate = null;
		this.headers().forEach((header) => (header.direction = SortDirection.EMPTY));
		this.store.reset();
	}

	onSort($event: SortEvent) {
		this.headers()
			.filter((header) => header.sortable() !== $event.column)
			.forEach((header) => (header.direction = SortDirection.EMPTY));
		this.store.sortBy($event);
	}

	editNews(id: number) {
		this.selectedNewsId = id;
		this.showNewsDetails = true;
		setTimeout(() => {
			HtmlUtility.scrollIntoView('newsForm');
		}, 1);
	}

	async removeNews(modal: NgbActiveModal) {
		if (await this.store.remove(this.selectedNewsId)) {
			modal.close();
		}
	}

	openRemoveModal(id: number, removeNewsForm: TemplateRef<unknown>) {
		this.selectedNewsId = id;
		this.store.clearRemoveError();
		this.open(removeNewsForm);
	}

	createNews() {
		this.selectedNewsId = -1;
		this.showNewsDetails = true;
		setTimeout(() => {
			HtmlUtility.scrollIntoView('newsForm');
		}, 1);
	}

	closeNewsDetails() {
		this.showNewsDetails = false;
	}
}
