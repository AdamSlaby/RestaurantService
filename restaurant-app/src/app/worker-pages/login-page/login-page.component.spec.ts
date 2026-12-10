import {screen} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aLoginResponse} from '../../../testing/builders/login-response';
import {expectNoUnansweredRequests, renderApp} from '../../../testing/render-app';
import {contentsOf} from '../../../testing/storage';

type User = ReturnType<typeof userEvent.setup>;

const LOGIN = '/employee/login';

async function submitLoginForm(user: User, username: string, password: string): Promise<void> {
  await user.type(screen.getByPlaceholderText('Nazwa użytkownika'), username);
  await user.type(screen.getByPlaceholderText('Hasło'), password);
  await user.click(screen.getByRole('button', {name: 'Zaloguj się'}));
}

describe('Login page', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('shows "Nazwa użytkownika jest wymagana" and sends nothing when the username is empty', async () => {
    const user = userEvent.setup();
    const {backend} = await renderApp('/login');

    await user.type(screen.getByPlaceholderText('Hasło'), 'tajne-haslo');
    await user.click(screen.getByRole('button', {name: 'Zaloguj się'}));

    expect(screen.queryByText('Nazwa użytkownika jest wymagana')).not.toBeNull();
    expect(backend.requests('POST', LOGIN)).toEqual([]);
  });

  it('shows "Hasło jest wymagane" and sends nothing when the password is empty', async () => {
    const user = userEvent.setup();
    const {backend} = await renderApp('/login');

    await user.type(screen.getByPlaceholderText('Nazwa użytkownika'), 'jkowalski');
    await user.click(screen.getByRole('button', {name: 'Zaloguj się'}));

    expect(screen.queryByText('Hasło jest wymagane')).not.toBeNull();
    expect(backend.requests('POST', LOGIN)).toEqual([]);
  });

  it('sends the entered username and password to the backend', async () => {
    const user = userEvent.setup();
    const {backend} = await renderApp('/login');
    backend.on('POST', LOGIN).reply(200, aLoginResponse());

    await submitLoginForm(user, 'jkowalski', 'tajne-haslo');
    await backend.settled();

    const bodies = backend.requests('POST', LOGIN).map(request => request.body);
    expect(bodies).toEqual([{username: 'jkowalski', password: 'tajne-haslo'}]);
  });

  it('stores the session the backend returns after a successful login', async () => {
    const user = userEvent.setup();
    const {backend} = await renderApp('/login');
    backend.on('POST', LOGIN).reply(200, aLoginResponse({
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
      fullName: 'Jan Kowalski',
      role: 'manager',
      restaurantId: 3,
      employeeId: 12,
    }));

    await submitLoginForm(user, 'jkowalski', 'tajne-haslo');
    await backend.settled();

    expect(contentsOf(localStorage)).toEqual({
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
      fullName: 'Jan Kowalski',
      role: 'manager',
      restaurantId: '3',
      employeeId: '12',
    });
  });

  it('opens the dashboard with a full page load after a successful login', async () => {
    const user = userEvent.setup();
    const {backend, navigation} = await renderApp('/login');
    backend.on('POST', LOGIN).reply(200, aLoginResponse());

    await submitLoginForm(user, 'jkowalski', 'tajne-haslo');
    await backend.settled();

    expect(navigation.pageLoads).toEqual([{method: 'assign', url: '/admin'}]);
  });

  it('shows the message the backend returns for rejected credentials', async () => {
    const user = userEvent.setup();
    const {backend} = await renderApp('/login');
    backend.on('POST', LOGIN).reply(401, {password: 'Hasło lub nazwa użytkownika są nieprawidłowe'});

    await submitLoginForm(user, 'jkowalski', 'zle-haslo');
    await backend.settled();

    expect(screen.queryByText('Hasło lub nazwa użytkownika są nieprawidłowe')).not.toBeNull();
  });

  // BUG? The backend answers rejected credentials with 401, and the 401 interceptor
  // takes that for an expired session: it clears the storage and reloads /login, so the
  // message from the previous test is replaced by an empty form almost at once.
  it('reloads the login page when the backend rejects the credentials', async () => {
    const user = userEvent.setup();
    const {backend, navigation} = await renderApp('/login');
    backend.on('POST', LOGIN).reply(401, {password: 'Hasło lub nazwa użytkownika są nieprawidłowe'});

    await submitLoginForm(user, 'jkowalski', 'zle-haslo');
    await backend.settled();

    expect(navigation.pageLoads).toEqual([{method: 'replace', url: '/login'}]);
  });

  // BUG? Spaces pass the required check, the backend rejects them under the key
  // "username", and the page only shows the message under "password", so the user
  // gets no feedback at all.
  it('shows no message when the backend rejects a username made of spaces', async () => {
    const user = userEvent.setup();
    const {backend} = await renderApp('/login');
    backend.on('POST', LOGIN).reply(400, {username: 'Nazwa użytkownika nie może być pusta'});

    await submitLoginForm(user, '   ', 'tajne-haslo');
    await backend.settled();

    expect(screen.queryByText('Nazwa użytkownika nie może być pusta')).toBeNull();
  });
});
