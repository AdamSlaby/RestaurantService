import { DatePipe } from '@angular/common';
import {
	ChangeDetectorRef,
	Component,
	OnInit,
	ChangeDetectionStrategy,
	inject,
	TemplateRef,
	viewChildren,
} from '@angular/core';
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
import { Subscription } from 'rxjs';

import { NgbDateToDateAdapter } from 'src/app/adapter/datepicker-date-adapter';
import { NewsFilters } from 'src/app/model/news/news-filters';
import { NewsService } from 'src/app/service/news.service';

import { NgbdSortableHeaderDirective } from '../../directive/ngbd-sortable-header.directive';
import { NewsListView } from '../../model/news/news-list-view';
import { SortDirection } from '../../model/sort-direction';
import { SortEvent } from '../../model/sort-event';
import { HtmlUtility } from '../../utility/html-utility';
import { NewsFormComponent } from '../news-form/news-form.component';

@Component({
	selector: 'app-news-page',
	templateUrl: './news-page.component.html',
	styleUrls: ['./news-page.component.scss'],
	providers: [{ provide: NgbDateAdapter, useClass: NgbDateToDateAdapter }],
	changeDetection: ChangeDetectionStrategy.Eager,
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
export class NewsPageComponent implements OnInit {
	private listRequest?: Subscription;
	private cd = inject(ChangeDetectorRef);
	private newsService = inject(NewsService);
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
	previousPage!: number;
	pageNr!: number;
	showNewsDetails = false;
	newsList: NewsListView | null = null;
	sortEvent: SortEvent | null = null;
	removeError: string | null = null;

	ngOnInit(): void {
		this.pageNr = 1;
		this.previousPage = 1;
		this.getNewsList(this.filters);
	}

	open(content: TemplateRef<unknown>) {
		this.modalService.open(content, {});
	}

	filterNews() {
		this.pageNr = 1;
		this.previousPage = 1;

		const filters = this.filters;

		filters.pageNr = 0;
		this.getNewsList(filters);
	}

	resetFilters() {
		this.chosenNewsId = null;
		this.chosenEmployeeId = null;
		this.chosenTitle = null;
		this.chosenDate = null;
		this.pageNr = 1;
		this.previousPage = 1;
		this.sortEvent = null;
		this.headers().forEach((header) => (header.direction = SortDirection.EMPTY));
		this.getNewsList(this.filters);
	}

	onSort($event: SortEvent) {
		this.headers()
			.filter((header) => header.sortable() !== $event.column)
			.forEach((header) => (header.direction = SortDirection.EMPTY));
		this.sortEvent = $event;
		this.getNewsList(this.filters);
	}

	loadPage(page: number) {
		const filters = this.filters;

		filters.pageNr = page - 1;

		if (this.previousPage !== this.pageNr) {
			this.listRequest?.unsubscribe();
			this.listRequest = this.newsService.getNewsList(filters).subscribe(
				(data) => {
					this.previousPage = this.pageNr;
					this.pageNr = page;
					this.newsList = data;
					this.newsList.news.forEach((el) => (el.date = new Date(el.date)));
				},
				(error) => {
					console.error(error);
				},
			);
		}
	}

	editNews(id: number) {
		this.selectedNewsId = id;
		this.showNewsDetails = true;
		setTimeout(() => {
			HtmlUtility.scrollIntoView('newsForm');
		}, 1);
	}

	removeNews(modal: NgbActiveModal) {
		this.newsService.deleteNews(this.selectedNewsId).subscribe(
			() => {
				modal.close();
				this.getNewsList(this.filters);
			},
			(error) => {
				const message = error.error ? Object.values(error.error)[0] : undefined;

				this.removeError = typeof message === 'string' ? message : 'Nie udało się usunąć wiadomości.';
				console.error(error);
			},
		);
	}

	openRemoveModal(id: number, removeNewsForm: TemplateRef<unknown>) {
		this.selectedNewsId = id;
		this.removeError = null;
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

	getNewsList(filters: NewsFilters) {
		this.listRequest?.unsubscribe();
		this.listRequest = this.newsService.getNewsList(filters).subscribe(
			(data) => {
				this.newsList = data;
				this.newsList.news.forEach((el) => (el.date = new Date(el.date)));
				console.log(data);
			},
			(error) => {
				console.error(error);
			},
		);
	}

	get filters(): NewsFilters {
		return {
			newsId: this.chosenNewsId,
			employeeId: this.chosenEmployeeId,
			title: this.chosenTitle,
			date: this.chosenDate,
			sortEvent: this.sortEvent,
			pageNr: this.pageNr - 1,
		};
	}
}
