import { TestBed } from '@angular/core/testing';

import { VisitorStore } from './visitor.store';

describe('VisitorStore', () => {
	beforeEach(() => sessionStorage.clear());

	afterEach(() => sessionStorage.clear());

	it('restores the restaurant chosen earlier in this tab', () => {
		sessionStorage.setItem('restaurantId', '2');

		const visitor = TestBed.inject(VisitorStore);

		expect(visitor.restaurantId()).toBe('2');
	});

	it('has no restaurant when none was chosen in this tab', () => {
		const visitor = TestBed.inject(VisitorStore);

		expect(visitor.restaurantId()).toBeNull();
	});

	it('shows the chosen restaurant and keeps it for a reload of the tab', () => {
		const visitor = TestBed.inject(VisitorStore);

		visitor.chooseRestaurant(3);

		expect([visitor.restaurantId(), sessionStorage.getItem('restaurantId')]).toEqual(['3', '3']);
	});
});
