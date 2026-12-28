import { Component, inject, signal } from '@angular/core';
import { email, form, FormField, FormRoot, required } from '@angular/forms/signals';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPhone, faEnvelope, faLocationDot, faCity } from '@fortawesome/free-solid-svg-icons';
import { TranslatePipe } from '@ngx-translate/core';

import { BusyDirective } from '../../directive/busy.directive';
import { notLongerThan, requiredMatching } from '../../forms/rules';
import { serverErrors } from '../../forms/server-errors';
import { hasVisibleErrors } from '../../forms/visible-errors';
import { MailInfo } from '../../model/mail-info';
import { RegexPattern } from '../../model/regex-pattern';
import { DayPipe } from '../../pipe/day.pipe';
import { LocalDatePipe } from '../../pipe/local-date.pipe';
import { PhonePipe } from '../../pipe/phone.pipe';
import { FieldErrorsComponent } from '../../shared/field-errors/field-errors.component';
import { FooterComponent } from '../common/footer/footer.component';
import { HeaderComponent } from '../common/header/header.component';
import { TopicImageComponent } from '../common/topic-image/topic-image.component';
import { ContactPageStore } from './contact-page.store';

const EMPTY_MAIL: MailInfo = { name: '', email: '', phoneNumber: '', subject: '', content: '' };

@Component({
	selector: 'app-contact',
	templateUrl: './contact.component.html',
	styleUrls: ['./contact.component.scss'],
	providers: [ContactPageStore],
	imports: [
		BusyDirective,
		LocalDatePipe,
		TranslatePipe,
		FieldErrorsComponent,
		HeaderComponent,
		TopicImageComponent,
		FaIconComponent,
		FormRoot,
		FormField,
		FooterComponent,
		PhonePipe,
		DayPipe,
	],
})
export class ContactComponent {
	protected readonly store = inject(ContactPageStore);
	protected readonly hasVisibleErrors = hasVisibleErrors;

	protected contactImg = 'assets/contact_image.jpg';
	protected faPhone = faPhone;
	protected faEnvelope = faEnvelope;
	protected faLocationDot = faLocationDot;
	protected faCity = faCity;

	private readonly mail = signal<MailInfo>({ ...EMPTY_MAIL });
	protected readonly contactForm = form(
		this.mail,
		(path) => {
			requiredMatching(path.name, RegexPattern.NAME, {
				required: 'contact.page.name.required',
				invalid: 'contact.page.name.invalid',
				tooLong: { max: 32, message: 'contact.page.name.tooLong' },
			});
			required(path.email, { message: 'contact.page.emailField.required' });
			email(path.email, { message: 'contact.page.emailField.invalid' });
			requiredMatching(path.phoneNumber, RegexPattern.PHONE, {
				required: 'contact.page.phoneNumber.required',
				invalid: 'contact.page.phoneNumber.invalid',
			});
			required(path.subject, { message: 'contact.page.subject.required' });
			notLongerThan(path.subject, 100, 'contact.page.subject.tooLong');
			required(path.content, { message: 'contact.page.content.required' });
			notLongerThan(path.content, 1000, 'contact.page.content.tooLong');
		},
		{
			submission: {
				action: async (field) => {
					if (await this.store.send(field().value())) {
						field().reset({ ...EMPTY_MAIL });

						return undefined;
					}

					return serverErrors(
						this.store.errors(),
						{
							name: field.name,
							email: field.email,
							phoneNumber: field.phoneNumber,
							subject: field.subject,
							content: field.content,
						},
						field,
					);
				},
				onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
			},
		},
	);
}
