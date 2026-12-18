import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { NgbToast } from '@ng-bootstrap/ng-bootstrap';

import { NotificationStore } from '../../store/notification.store';

@Component({
	selector: 'app-notification-toasts',
	templateUrl: './notification-toasts.component.html',
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [NgbToast],
})
export class NotificationToastsComponent {
	protected readonly notifications = inject(NotificationStore);
	protected readonly hideAfter = 8000;
}
