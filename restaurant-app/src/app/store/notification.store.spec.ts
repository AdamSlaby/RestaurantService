import { TestBed } from '@angular/core/testing';

import { NotificationStore } from './notification.store';

describe('NotificationStore', () => {
	let notifications: InstanceType<typeof NotificationStore>;

	beforeEach(() => {
		notifications = TestBed.inject(NotificationStore);
	});

	describe('notices', () => {
		it('is empty when the service is created', () => {
			expect(notifications.notices()).toEqual([]);
		});
	});

	describe('show', () => {
		it('adds each different text as its own notice, oldest first', () => {
			notifications.show('Pierwszy');
			notifications.show('Drugi');

			const result = notifications.notices().map((notice) => notice.text);

			expect(result).toEqual(['Pierwszy', 'Drugi']);
		});

		it('does not add a text that is already shown', () => {
			notifications.show('Ten sam');
			notifications.show('Ten sam');

			const result = notifications.notices().length;

			expect(result).toBe(1);
		});
	});

	describe('showSuccess', () => {
		it('adds a notice of a success, where show adds one of an error', () => {
			notifications.show('Błąd');
			notifications.showSuccess('Zapisano');

			expect(notifications.notices().map(({ text, kind }) => [text, kind])).toEqual([
				['Błąd', 'error'],
				['Zapisano', 'success'],
			]);
		});

		it('replaces the same text already shown, so each success is seen for the whole time', () => {
			notifications.showSuccess('Zapisano');

			const first = notifications.notices()[0];

			notifications.showSuccess('Zapisano');

			expect(notifications.notices().map((notice) => notice.id === first.id)).toEqual([false]);
		});
	});

	describe('dismiss', () => {
		it('removes only the dismissed notice', () => {
			notifications.show('Pierwszy');
			notifications.show('Drugi');

			notifications.dismiss(notifications.notices()[0]);

			expect(notifications.notices().map((notice) => notice.text)).toEqual(['Drugi']);
		});

		it('shows the same text again as a new notice after it was dismissed', () => {
			notifications.show('Ten sam');

			const first = notifications.notices()[0];

			notifications.dismiss(first);

			notifications.show('Ten sam');

			expect(notifications.notices().map((notice) => notice.id === first.id)).toEqual([false]);
		});
	});
});
