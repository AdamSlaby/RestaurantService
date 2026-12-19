import {
	Component,
	ElementRef,
	ChangeDetectionStrategy,
	effect,
	inject,
	input,
	output,
	signal,
	untracked,
	viewChild,
} from '@angular/core';
import { FormBuilder, FormGroupDirective, Validators, ReactiveFormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark, faNewspaper } from '@fortawesome/free-solid-svg-icons';

import { NewsFormStore } from './news-form.store';

@Component({
	selector: 'app-news-form',
	templateUrl: './news-form.component.html',
	styleUrls: ['./news-form.component.scss'],
	providers: [NewsFormStore],
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [FaIconComponent, ReactiveFormsModule],
})
export class NewsFormComponent {
	protected readonly store = inject(NewsFormStore);
	private fb = inject(FormBuilder);

	readonly form = viewChild(FormGroupDirective);
	readonly imageInput = viewChild<ElementRef<HTMLInputElement>>('imageInput');
	readonly newsId = input.required<number>();
	readonly closeNewsDetails = output<void>();
	readonly saved = output<void>();
	faXmark = faXmark;
	faNewspaper = faNewspaper;
	readonly imageUrl = signal<string | null>(null);
	newsForm = this.fb.group({
		image: this.fb.control<File | null>(null),
		title: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(200)]),
		content: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(2500)]),
	});

	constructor() {
		this.store.show(this.newsId);
		this.fillFormWithLoadedNews();
		this.emptyFormForNewNews();
	}

	get f() {
		return this.newsForm.controls;
	}

	async onNewsFormSubmit() {
		const isNew = this.store.isNew();

		if (!(await this.store.save(this.newsForm.getRawValue()))) {
			this.newsForm.markAsPristine();

			return;
		}

		if (isNew) {
			this.form()?.resetForm();
			this.imageUrl.set(null);

			const imageInput = this.imageInput();

			if (imageInput) {
				imageInput.nativeElement.value = '';
			}
		}

		this.saved.emit();
	}

	closeComponent() {
		this.closeNewsDetails.emit();
	}

	uploadPhoto($event: Event) {
		const file = $event.target instanceof HTMLInputElement ? $event.target.files?.[0] : undefined;

		if (file) {
			this.newsForm.patchValue({
				image: file,
			});

			const reader = new FileReader();

			reader.onload = () => {
				this.imageUrl.set(typeof reader.result === 'string' ? reader.result : null);
			};
			reader.readAsDataURL(file);
		} else {
			this.newsForm.patchValue({
				image: null,
			});
		}
	}

	private fillFormWithLoadedNews(): void {
		effect(() => {
			const news = this.store.news();

			if (news) {
				untracked(() => this.newsForm.patchValue({ title: news.info.title, content: news.info.content }));
			}
		});
	}

	private emptyFormForNewNews(): void {
		effect(() => {
			if (this.store.isNew()) {
				untracked(() => this.empty());
			}
		});
	}

	private empty(): void {
		const directive = this.form();

		if (directive?.form) {
			directive.resetForm();
		} else {
			this.newsForm.reset();
		}
	}
}
