import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { email, form, FormField, FormRoot, required } from '@angular/forms/signals';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPhone, faEnvelope, faLocationDot, faCity } from '@fortawesome/free-solid-svg-icons';

import { notLongerThan, requiredMatching } from '../../forms/rules';
import { serverErrors } from '../../forms/server-errors';
import { MailInfo } from '../../model/mail-info';
import { RegexPattern } from '../../model/regex-pattern';
import { DayPipe } from '../../pipe/day.pipe';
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
		FieldErrorsComponent,
		HeaderComponent,
		TopicImageComponent,
		FaIconComponent,
		FormRoot,
		FormField,
		FooterComponent,
		DatePipe,
		PhonePipe,
		DayPipe,
	],
})
export class ContactComponent {
	protected readonly store = inject(ContactPageStore);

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
				required: 'Imię jest wymagane',
				invalid: 'Imię jest nieprawidłowe',
				tooLong: { max: 32, message: 'Imię jest za długie. Może mieć maksymalnie 32 znaki' },
			});
			required(path.email, { message: 'Email jest wymagany' });
			email(path.email, { message: 'Email jest nieprawidłowy' });
			requiredMatching(path.phoneNumber, RegexPattern.PHONE, {
				required: 'Numer telefonu jest wymagany',
				invalid: 'Numer telefonu jest nieprawidłowy',
			});
			required(path.subject, { message: 'Temat maila jest wymagany' });
			notLongerThan(path.subject, 100, 'Temat maila jest za długi. Może mieć maksymalnie 100 znaków');
			required(path.content, { message: 'Treść maila jest wymagana' });
			notLongerThan(path.content, 1000, 'Treść maila jest za długa. Może mieć maksymalnie 1000 znaków');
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
