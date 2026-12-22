import { Component, inject } from '@angular/core';

import { NgbToast } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { NotificationStore } from '../../store/notification.store';

@Component({
	selector: 'app-notification-toasts',
	templateUrl: './notification-toasts.component.html',
	imports: [NgbToast, TranslatePipe],
})
export class NotificationToastsComponent {
	protected readonly notifications = inject(NotificationStore);
	protected readonly hideAfter = 8000;
}
