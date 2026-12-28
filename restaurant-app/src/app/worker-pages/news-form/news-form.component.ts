import { Component, ElementRef, effect, inject, input, output, signal, untracked, viewChild } from '@angular/core';
import { disabled, form, FormField, FormRoot, required } from '@angular/forms/signals';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark, faNewspaper } from '@fortawesome/free-solid-svg-icons';
import { TranslatePipe } from '@ngx-translate/core';

import { BusyDirective } from '../../directive/busy.directive';
import { notLongerThan } from '../../forms/rules';
import { serverErrors } from '../../forms/server-errors';
import { hasVisibleErrors } from '../../forms/visible-errors';
import { FieldErrorsComponent } from '../../shared/field-errors/field-errors.component';
import { NewsFormStore } from './news-form.store';

/** What the form edits; the picture is a file, kept next to the form, since a form model holds plain values only. */
interface NewsText {
	title: string;
	content: string;
}

const EMPTY_NEWS: NewsText = { title: '', content: '' };

/** The backend's messages without the picture's, which the picture's own field shows. */
function withoutImage(errors: ReadonlyMap<string, string>): Map<string, string> {
	return new Map([...errors].filter(([field]) => field !== 'image'));
}

@Component({
	selector: 'app-news-form',
	templateUrl: './news-form.component.html',
	styleUrls: ['./news-form.component.scss'],
	providers: [NewsFormStore],
	imports: [BusyDirective, TranslatePipe, FieldErrorsComponent, FaIconComponent, FormRoot, FormField],
})
export class NewsFormComponent {
	protected readonly store = inject(NewsFormStore);
	protected readonly hasVisibleErrors = hasVisibleErrors;
	protected readonly imageInput = viewChild<ElementRef<HTMLInputElement>>('imageInput');
	public readonly newsId = input.required<number>();
	public readonly closeNewsDetails = output<void>();
	public readonly saved = output<void>();
	protected faXmark = faXmark;
	protected faNewspaper = faNewspaper;
	protected readonly imageUrl = signal<string | null>(null);
	protected readonly image = signal<File | null>(null);
	private readonly text = signal<NewsText>(EMPTY_NEWS);
	protected readonly newsForm = form(
		this.text,
		(path) => {
			disabled(path, { when: () => !this.store.isNew() && this.store.news() === null });
			required(path.title, { message: 'newsEditor.form.titleField.required' });
			notLongerThan(path.title, 200, 'newsEditor.form.titleField.tooLong');
			required(path.content, { message: 'newsEditor.form.content.required' });
			notLongerThan(path.content, 2500, 'newsEditor.form.content.tooLong');
		},
		{
			submission: {
				action: async (field) => {
					const isNew = this.store.isNew();

					if (await this.store.save({ ...field().value(), image: this.image() })) {
						if (isNew) {
							this.empty();
						} else {
							field().reset();
						}

						this.saved.emit();

						return undefined;
					}

					return serverErrors(
						withoutImage(this.store.errors()),
						{ title: field.title, content: field.content },
						field,
					);
				},
				onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
			},
		},
	);

	constructor() {
		this.store.show(this.newsId);
		this.fillFormWithLoadedNews();
		this.emptyFormForNewNews();
	}

	protected closeComponent(): void {
		this.closeNewsDetails.emit();
	}

	protected uploadPhoto($event: Event): void {
		const file = $event.target instanceof HTMLInputElement ? $event.target.files?.[0] : undefined;

		if (file) {
			this.image.set(file);

			const reader = new FileReader();

			reader.onload = (): void => {
				this.imageUrl.set(typeof reader.result === 'string' ? reader.result : null);
			};
			reader.readAsDataURL(file);
		} else {
			this.image.set(null);
		}
	}

	private fillFormWithLoadedNews(): void {
		effect(() => {
			const news = this.store.news();

			if (news) {
				untracked(() => this.newsForm().reset({ title: news.info.title, content: news.info.content }));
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
		this.newsForm().reset(EMPTY_NEWS);
		this.image.set(null);
		this.imageUrl.set(null);

		const imageInput = this.imageInput();

		if (imageInput) {
			imageInput.nativeElement.value = '';
		}
	}
}
