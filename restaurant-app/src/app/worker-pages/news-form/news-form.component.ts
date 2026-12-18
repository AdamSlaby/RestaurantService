import {
	Component,
	ElementRef,
	Input,
	ChangeDetectionStrategy,
	inject,
	output,
	viewChild,
	ViewChild,
} from '@angular/core';
import { UntypedFormBuilder, NgForm, Validators, ReactiveFormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark, faNewspaper } from '@fortawesome/free-solid-svg-icons';
import { NgbCalendar } from '@ng-bootstrap/ng-bootstrap';

import { NewsService } from 'src/app/service/news.service';

import { News } from '../../model/news/news';
import { SessionService } from '../../service/session.service';
import { ErrorUtility } from '../../utility/error-utility';

@Component({
	selector: 'app-news-form',
	templateUrl: './news-form.component.html',
	styleUrls: ['./news-form.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [FaIconComponent, ReactiveFormsModule],
})
export class NewsFormComponent {
	private session = inject(SessionService);
	private calendar = inject(NgbCalendar);
	private fb = inject(UntypedFormBuilder);
	private newsService = inject(NewsService);

	@ViewChild('form') form!: NgForm;
	readonly imageInput = viewChild<ElementRef<HTMLInputElement>>('imageInput');
	@Input() set newsId(value: number) {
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
	readonly closeNewsDetails = output<void>();
	readonly saved = output<void>();
	faXmark = faXmark;
	faNewspaper = faNewspaper;
	_newsId!: number;
	errors: Map<string, string> = new Map<string, string>();
	loading = false;
	minDate = this.calendar.getToday();
	newsInfo!: News;
	isSuccessful = false;
	imageUrl?: string | null;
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

		this.news.set('employeeId', this.session.employeeId() || '');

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

					const imageInput = this.imageInput();

					if (imageInput) {
						imageInput.nativeElement.value = '';
					}

					this.isSuccessful = true;
					this.saved.emit();
				},
				(error) => {
					this.errors = ErrorUtility.fieldErrors(error);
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
					this.errors = ErrorUtility.fieldErrors(error);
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

	uploadPhoto($event: Event) {
		const file = $event.target instanceof HTMLInputElement ? $event.target.files?.[0] : undefined;

		if (file) {
			this.newsForm.patchValue({
				image: file,
			});

			const reader = new FileReader();

			reader.onload = () => {
				this.imageUrl = reader.result as string;
			};
			reader.readAsDataURL(file);
		} else {
			this.newsForm.patchValue({
				image: null,
			});
		}

		console.log(this.newsForm.get('image')?.value);
	}
}
