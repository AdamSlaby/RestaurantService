import { Service, Signal, signal } from '@angular/core';

export interface Notice {
	id: number;
	text: string;
}

/** Messages shown to the user as toasts; a text already shown is not added again. */
@Service()
export class NotificationService {
	private readonly shown = signal<Notice[]>([]);
	private nextId = 0;

	public readonly notices: Signal<Notice[]> = this.shown.asReadonly();

	public show(text: string): void {
		if (this.shown().some((notice) => notice.text === text)) {
			return;
		}

		this.shown.update((notices) => [...notices, { id: this.nextId++, text }]);
	}

	public dismiss(notice: Notice): void {
		this.shown.update((notices) => notices.filter((shown) => shown.id !== notice.id));
	}
}
