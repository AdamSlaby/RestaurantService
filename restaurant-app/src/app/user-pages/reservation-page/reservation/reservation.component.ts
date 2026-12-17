import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { NgbCalendar } from '@ng-bootstrap/ng-bootstrap';

import { FooterComponent } from '../../common/footer/footer.component';
import { HeaderComponent } from '../../common/header/header.component';
import { TopicImageComponent } from '../../common/topic-image/topic-image.component';

@Component({
	selector: 'app-reservation',
	templateUrl: './reservation.component.html',
	styleUrls: ['./reservation.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [HeaderComponent, TopicImageComponent, RouterOutlet, FooterComponent],
})
export class ReservationComponent {
	private calendar = inject(NgbCalendar);

	reservationImgUrl = 'assets/reservation_image.jpg';
}
