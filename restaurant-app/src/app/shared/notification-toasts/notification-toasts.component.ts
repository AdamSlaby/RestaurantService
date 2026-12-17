import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { NgbToast } from '@ng-bootstrap/ng-bootstrap';

import { NotificationService } from '../../service/notification.service';

@Component({
	selector: 'app-notification-toasts',
	templateUrl: './notification-toasts.component.html',
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [NgbToast],
})
export class NotificationToastsComponent {
	protected readonly notifications = inject(NotificationService);
	protected readonly hideAfter = 8000;
}
