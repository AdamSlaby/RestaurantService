/** A logged-in employee's session, as `SessionStore` stores it in localStorage. */
export interface StoredSession {
	fullName: string;
	role: string;
	restaurantId: string;
	employeeId: string;
}

export function aSession(overrides: Partial<StoredSession> = {}): StoredSession {
	return {
		fullName: 'Jan Kowalski',
		role: 'manager',
		restaurantId: '1',
		employeeId: '1',
		...overrides,
	};
}
