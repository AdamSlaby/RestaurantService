import { DatePipe } from '@angular/common';
import { Component, ChangeDetectionStrategy, inject } from '@angular/core';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCity, faEnvelope, faLocationDot, faPhone } from '@fortawesome/free-solid-svg-icons';

import { DayPipe } from '../../../pipe/day.pipe';
import { PhonePipe } from '../../../pipe/phone.pipe';
import { FooterStore } from './footer.store';

@Component({
	selector: 'app-footer',
	templateUrl: './footer.component.html',
	styleUrls: ['./footer.component.scss'],
	providers: [FooterStore],
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [FaIconComponent, DatePipe, PhonePipe, DayPipe],
})
export class FooterComponent {
	protected readonly store = inject(FooterStore);

	faPhone = faPhone;
	faEnvelope = faEnvelope;
	faLocationDot = faLocationDot;
	faCity = faCity;
}
