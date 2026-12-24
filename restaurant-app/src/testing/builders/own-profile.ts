import { OwnProfile } from '../../app/model/own-profile';

export function anOwnProfile(overrides: Partial<OwnProfile> = {}): OwnProfile {
	return { employeeId: 1, fullName: 'Jan Kowalski', role: 'manager', restaurantId: 1, ...overrides };
}
