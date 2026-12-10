import {LoginResponse} from '../../app/model/login-response';

export function aLoginResponse(overrides: Partial<LoginResponse> = {}): LoginResponse {
  return {
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    fullName: 'Jan Kowalski',
    role: 'manager',
    restaurantId: 1,
    employeeId: 1,
    ...overrides,
  };
}
