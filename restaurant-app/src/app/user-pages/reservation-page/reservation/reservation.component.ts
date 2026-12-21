import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { FooterComponent } from '../../common/footer/footer.component';
import { HeaderComponent } from '../../common/header/header.component';
import { TopicImageComponent } from '../../common/topic-image/topic-image.component';

@Component({
	selector: 'app-reservation',
	templateUrl: './reservation.component.html',
	styleUrls: ['./reservation.component.scss'],
	imports: [HeaderComponent, TopicImageComponent, RouterOutlet, FooterComponent],
})
export class ReservationComponent {
	protected reservationImgUrl = 'assets/reservation_image.jpg';
}
