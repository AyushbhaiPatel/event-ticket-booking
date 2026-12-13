import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { authApi } from '../api/auth';
import { ApiError } from '../api/client';
import { renderWithProviders, userSession } from '../test/renderWithProviders';
import { LoginPage } from './LoginPage';

vi.mock('../api/auth', () => ({ authApi: { login: vi.fn(), register: vi.fn() } }));

describe('LoginPage', () => {
  beforeEach(() => {
    vi.mocked(authApi.login).mockReset();
  });

  it('logs the user in and takes them to the events page', async () => {
    vi.mocked(authApi.login).mockResolvedValue(userSession);
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login', extraRoutes: { '/': <p>Events home</p> } });

    await userEvent.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'secret-pass-1');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(authApi.login).toHaveBeenCalledWith({ email: 'asha@example.com', password: 'secret-pass-1' });
    expect(await screen.findByText('Events home')).toBeInTheDocument();
  });

  it('shows the server error when credentials are wrong', async () => {
    vi.mocked(authApi.login).mockImplementation(async () => {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    });
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' });

    await userEvent.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'nope');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });
});
