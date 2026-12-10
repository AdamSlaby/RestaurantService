/** A logged-in employee's session, as the login page leaves it in localStorage. */
export interface StoredSession {
  accessToken: string;
  refreshToken: string;
  fullName: string;
  role: string;
  restaurantId: string;
  employeeId: string;
}

export function aSession(overrides: Partial<StoredSession> = {}): StoredSession {
  return {
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    fullName: 'Jan Kowalski',
    role: 'manager',
    restaurantId: '1',
    employeeId: '1',
    ...overrides,
  };
}
