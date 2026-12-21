import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { NotificationToastsComponent } from './shared/notification-toasts/notification-toasts.component';

@Component({
	selector: 'app-root',
	templateUrl: './app.component.html',
	styleUrls: ['./app.component.scss'],
	imports: [RouterOutlet, NotificationToastsComponent],
})
export class AppComponent {
	private title = 'restaurant-app';
}
