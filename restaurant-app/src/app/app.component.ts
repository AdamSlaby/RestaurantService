import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { NotificationToastsComponent } from './shared/notification-toasts/notification-toasts.component';

@Component({
	selector: 'app-root',
	templateUrl: './app.component.html',
	styleUrls: ['./app.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [RouterOutlet, NotificationToastsComponent],
})
export class AppComponent {
	title = 'restaurant-app';
}
