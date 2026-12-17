import { NgClass } from '@angular/common';
import {
	Component,
	ElementRef,
	EventEmitter,
	Input,
	Output,
	ViewChild,
	ChangeDetectionStrategy,
	inject,
} from '@angular/core';
import { UntypedFormBuilder, NgForm, Validators, ReactiveFormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark, faNewspaper } from '@fortawesome/free-solid-svg-icons';
import { NgbCalendar } from '@ng-bootstrap/ng-bootstrap';

import { NewsService } from 'src/app/service/news.service';

import { News } from '../../model/news/news';

@Component({
	selector: 'app-news-form',
	templateUrl: './news-form.component.html',
	styleUrls: ['./news-form.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [FaIconComponent, ReactiveFormsModule, NgClass],
})
export class NewsFormComponent {
	private calendar = inject(NgbCalendar);
	private fb = inject(UntypedFormBuilder);
	private newsService = inject(NewsService);

	@ViewChild('form') form!: NgForm;
	@ViewChild('imageInput') imageInput?: ElementRef<HTMLInputElement>;
	@Input() set newsId(value: any) {
		this._newsId = value;

		if (value !== -1) {
			this.newsService.getNews(this._newsId).subscribe(
				(data) => {
					this.newsInfo = data;
					this.newsInfo.info.date = new Date(this.newsInfo.info.date);
					this.newsForm.patchValue({
						title: this.newsInfo.info.title,
						content: this.newsInfo.info.content,
					});
				},
				(error) => {
					console.error(error);
				},
			);
		} else {
			this.newsForm.reset();
			this.form?.resetForm();
		}
	}
	@Output() closeNewsDetails = new EventEmitter<void>();
	@Output() saved = new EventEmitter<void>();
	faXmark = faXmark;
	faNewspaper = faNewspaper;
	_newsId!: any;
	errors: Map<string, string> = new Map<string, string>();
	loading = false;
	minDate = this.calendar.getToday();
	newsInfo!: News;
	isSuccessful = false;
	imageUrl: any;
	news: FormData = new FormData();
	newsForm = this.fb.group({
		image: [null],
		title: ['', [Validators.required, Validators.maxLength(200)]],
		content: ['', [Validators.required, Validators.maxLength(2500)]],
	});

	get f() {
		return this.newsForm.controls;
	}

	onNewsFormSubmit() {
		this.news = new FormData();
		this.errors.clear();

		let employeeId = '';

		if (localStorage.getItem('employeeId')) {
			employeeId = localStorage.getItem('employeeId') as string;
		}

		this.news.set('employeeId', employeeId);

		if (this.newsForm.get('image')?.value) {
			this.news.set('image', this.newsForm.get('image')?.value);
		}

		this.news.set('title', this.newsForm.get('title')?.value);
		this.news.set('content', this.newsForm.get('content')?.value);
		this.loading = true;

		if (this._newsId === -1) {
			this.newsService.addNews(this.news).subscribe(
				() => {
					this.loading = false;
					this.form.resetForm();
					this.imageUrl = null;

					if (this.imageInput) {
						this.imageInput.nativeElement.value = '';
					}

					this.isSuccessful = true;
					this.saved.emit();
				},
				(error) => {
					this.errors = new Map(Object.entries(error.error));
					this.newsForm.markAsPristine();
					this.loading = false;
					this.isSuccessful = false;
					console.error(error);
				},
			);
		} else {
			this.newsService.patchNews(this.news, this._newsId).subscribe(
				() => {
					this.loading = false;
					this.isSuccessful = true;
					this.saved.emit();
				},
				(error) => {
					this.errors = new Map(Object.entries(error.error));
					this.newsForm.markAsPristine();
					this.loading = false;
					this.isSuccessful = false;
					console.error(error);
				},
			);
		}
	}

	closeComponent() {
		this.closeNewsDetails.emit();
	}

	getInvalidControl() {
		const controls = this.f;

		for (const name in controls) {
			if (controls[name].invalid) {
				console.log(controls[name]);
			}
		}

		return true;
	}

	uploadPhoto($event: any) {
		if ($event.target.files[0]) {
			this.newsForm.patchValue({
				image: $event.target.files[0],
			});

			const reader = new FileReader();

			reader.onload = () => {
				this.imageUrl = reader.result as string;
			};
			reader.readAsDataURL($event.target.files[0]);
		} else {
			this.newsForm.patchValue({
				image: null,
			});
		}

		console.log(this.newsForm.get('image')?.value);
	}
}
