import { DatePipe } from '@angular/common';
import { Component, inject, viewChild } from '@angular/core';
import { FormBuilder, FormGroupDirective, Validators, ReactiveFormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPhone, faEnvelope, faLocationDot, faCity } from '@fortawesome/free-solid-svg-icons';

import { RegexPattern } from '../../model/regex-pattern';
import { DayPipe } from '../../pipe/day.pipe';
import { PhonePipe } from '../../pipe/phone.pipe';
import { FooterComponent } from '../common/footer/footer.component';
import { HeaderComponent } from '../common/header/header.component';
import { TopicImageComponent } from '../common/topic-image/topic-image.component';
import { ContactPageStore } from './contact-page.store';

@Component({
	selector: 'app-contact',
	templateUrl: './contact.component.html',
	styleUrls: ['./contact.component.scss'],
	providers: [ContactPageStore],
	imports: [
		HeaderComponent,
		TopicImageComponent,
		FaIconComponent,
		ReactiveFormsModule,
		FooterComponent,
		DatePipe,
		PhonePipe,
		DayPipe,
	],
})
export class ContactComponent {
	protected readonly store = inject(ContactPageStore);
	private fb = inject(FormBuilder);

	protected contactImg = 'assets/contact_image.jpg';
	protected faPhone = faPhone;
	protected faEnvelope = faEnvelope;
	protected faLocationDot = faLocationDot;
	protected faCity = faCity;
	private readonly formDirective = viewChild.required(FormGroupDirective);

	protected contactForm = this.fb.nonNullable.group({
		firstName: ['', [Validators.required, Validators.pattern(RegexPattern.NAME)]],
		email: ['', [Validators.required, Validators.email]],
		phoneNumber: ['', [Validators.required, Validators.pattern(RegexPattern.PHONE)]],
		subject: ['', [Validators.required, Validators.maxLength(100)]],
		content: ['', [Validators.required, Validators.maxLength(1000)]],
	});

	protected get f() {
		return this.contactForm.controls;
	}

	protected async onSubmit(): Promise<void> {
		const { firstName, email, phoneNumber, subject, content } = this.contactForm.getRawValue();

		if (await this.store.send({ name: firstName, email, phoneNumber, subject, content })) {
			this.formDirective().resetForm({ firstName: '', email: '', phoneNumber: '', subject: '', content: '' });
		} else {
			this.contactForm.markAsPristine();
		}
	}
}
