import { DatePipe } from '@angular/common';
import { Component, OnInit, ChangeDetectionStrategy, inject, viewChild } from '@angular/core';
import { UntypedFormBuilder, FormGroupDirective, Validators, ReactiveFormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPhone, faEnvelope, faLocationDot, faCity } from '@fortawesome/free-solid-svg-icons';

import { MailService } from 'src/app/service/mail.service';

import { MailInfo } from '../../model/mail-info';
import { RegexPattern } from '../../model/regex-pattern';
import { RestaurantInfo } from '../../model/restaurant/restaurant-info';
import { DayPipe } from '../../pipe/day.pipe';
import { PhonePipe } from '../../pipe/phone.pipe';
import { RestaurantService } from '../../service/restaurant.service';
import { ErrorUtility } from '../../utility/error-utility';
import { FooterComponent } from '../common/footer/footer.component';
import { HeaderComponent } from '../common/header/header.component';
import { TopicImageComponent } from '../common/topic-image/topic-image.component';

@Component({
	selector: 'app-contact',
	templateUrl: './contact.component.html',
	styleUrls: ['./contact.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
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
export class ContactComponent implements OnInit {
	private fb = inject(UntypedFormBuilder);
	private restaurantService = inject(RestaurantService);
	private mailService = inject(MailService);

	contactImg = 'assets/contact_image.jpg';
	faPhone = faPhone;
	faEnvelope = faEnvelope;
	faLocationDot = faLocationDot;
	faCity = faCity;
	loading = false;
	isSuccessful = false;
	errors: Map<string, string> = new Map<string, string>();
	restaurantInfo!: RestaurantInfo;
	readonly formDirective = viewChild.required(FormGroupDirective);

	contactForm = this.fb.group({
		firstName: ['', [Validators.required, Validators.pattern(RegexPattern.NAME)]],
		email: ['', [Validators.required, Validators.email]],
		phoneNumber: ['', [Validators.required, Validators.pattern(RegexPattern.PHONE)]],
		subject: ['', [Validators.required, Validators.maxLength(100)]],
		content: ['', [Validators.required, Validators.maxLength(1000)]],
	});

	ngOnInit(): void {
		const restaurantId = sessionStorage.getItem('restaurantId');

		this.restaurantService.getRestaurantInfo(restaurantId).subscribe(
			(data) => {
				this.restaurantInfo = data;
				this.restaurantInfo.openingHours.forEach((el) => {
					el.fromHour = new Date(el.fromHour);
					el.toHour = new Date(el.toHour);
				});
			},
			(error) => {
				console.error(error);
			},
		);
	}

	get f() {
		return this.contactForm.controls;
	}

	onSubmit() {
		this.errors.clear();
		this.loading = true;

		const mailInfo: MailInfo = {
			name: this.contactForm.get('firstName')?.value,
			email: this.contactForm.get('email')?.value,
			phoneNumber: this.contactForm.get('phoneNumber')?.value,
			subject: this.contactForm.get('subject')?.value,
			content: this.contactForm.get('content')?.value,
		};

		this.loading = true;
		this.mailService.sendMail(mailInfo).subscribe(
			() => {
				this.loading = false;
				this.isSuccessful = true;
				this.formDirective().resetForm({ firstName: '', email: '', phoneNumber: '', subject: '', content: '' });
			},
			(error) => {
				this.errors = ErrorUtility.fieldErrors(error);
				this.contactForm.markAsPristine();
				this.loading = false;
				this.isSuccessful = false;
				console.error(error);
			},
		);
	}
}
