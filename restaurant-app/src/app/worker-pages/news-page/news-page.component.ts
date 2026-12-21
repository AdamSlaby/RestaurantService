import { DatePipe } from '@angular/common';
import { Component, inject, TemplateRef, viewChildren } from '@angular/core';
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

	private readonly headers = viewChildren(NgbdSortableHeaderDirective);
	protected faPlus = faPlus;
	protected faEye = faEye;
	protected faPenToSquare = faPenToSquare;
	protected faXmark = faXmark;
	protected chosenNewsId?: string | null;
	protected chosenTitle?: string | null;
	protected chosenEmployeeId?: string | null;
	protected chosenDate?: Date | null;
	protected selectedNewsId!: number;
	protected showNewsDetails = false;

	private open(content: TemplateRef<unknown>): void {
		this.modalService.open(content, {});
	}

	protected filterNews(): void {
		this.store.search({
			newsId: this.chosenNewsId,
			employeeId: this.chosenEmployeeId,
			title: this.chosenTitle,
			date: this.chosenDate,
		});
	}

	protected resetFilters(): void {
		this.chosenNewsId = null;
		this.chosenEmployeeId = null;
		this.chosenTitle = null;
		this.chosenDate = null;
		this.headers().forEach((header) => (header.direction = SortDirection.EMPTY));
		this.store.reset();
	}

	protected onSort($event: SortEvent): void {
		this.headers()
			.filter((header) => header.sortable() !== $event.column)
			.forEach((header) => (header.direction = SortDirection.EMPTY));
		this.store.sortBy($event);
	}

	protected editNews(id: number): void {
		this.selectedNewsId = id;
		this.showNewsDetails = true;
		setTimeout(() => {
			HtmlUtility.scrollIntoView('newsForm');
		}, 1);
	}

	protected async removeNews(modal: NgbActiveModal): Promise<void> {
		if (await this.store.remove(this.selectedNewsId)) {
			modal.close();
		}
	}

	protected openRemoveModal(id: number, removeNewsForm: TemplateRef<unknown>): void {
		this.selectedNewsId = id;
		this.store.clearRemoveError();
		this.open(removeNewsForm);
	}

	protected createNews(): void {
		this.selectedNewsId = -1;
		this.showNewsDetails = true;
		setTimeout(() => {
			HtmlUtility.scrollIntoView('newsForm');
		}, 1);
	}

	protected closeNewsDetails(): void {
		this.showNewsDetails = false;
	}
}
