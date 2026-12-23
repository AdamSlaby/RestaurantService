import { Component, inject } from '@angular/core';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCity, faEnvelope, faLocationDot, faPhone } from '@fortawesome/free-solid-svg-icons';
import { TranslatePipe } from '@ngx-translate/core';

import { DayPipe } from '../../../pipe/day.pipe';
import { LocalDatePipe } from '../../../pipe/local-date.pipe';
import { PhonePipe } from '../../../pipe/phone.pipe';
import { FooterStore } from './footer.store';

@Component({
	selector: 'app-footer',
	templateUrl: './footer.component.html',
	styleUrls: ['./footer.component.scss'],
	providers: [FooterStore],
	imports: [LocalDatePipe, TranslatePipe, FaIconComponent, PhonePipe, DayPipe],
})
export class FooterComponent {
	protected readonly store = inject(FooterStore);

	protected faPhone = faPhone;
	protected faEnvelope = faEnvelope;
	protected faLocationDot = faLocationDot;
	protected faCity = faCity;
}
