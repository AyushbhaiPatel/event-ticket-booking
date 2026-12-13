import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { authApi } from '../api/auth';
import { ApiError } from '../api/client';
import { renderWithProviders, userSession } from '../test/renderWithProviders';
import { RegisterPage } from './RegisterPage';

vi.mock('../api/auth', () => ({ authApi: { login: vi.fn(), register: vi.fn() } }));

async function fillAndSubmit() {
  await userEvent.type(screen.getByLabelText(/full name/i), 'Asha Rao');
  await userEvent.type(screen.getByLabelText(/email/i), 'asha@example.com');
  await userEvent.type(screen.getByLabelText(/password/i), 'secret-pass-1');
  await userEvent.click(screen.getByRole('button', { name: /create account/i }));
}

describe('RegisterPage', () => {
  it('registers and lands on the events page', async () => {
    vi.mocked(authApi.register).mockResolvedValue(userSession);
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register', extraRoutes: { '/': <p>Events home</p> } });

    await fillAndSubmit();

    expect(authApi.register).toHaveBeenCalledWith({ name: 'Asha Rao', email: 'asha@example.com', password: 'secret-pass-1' });
    expect(await screen.findByText('Events home')).toBeInTheDocument();
  });

  it('shows field-level errors from the server', async () => {
    vi.mocked(authApi.register).mockImplementation(async () => {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Email must be valid', [{ field: 'email', message: 'Email must be valid' }]);
    });
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register' });

    await fillAndSubmit();

    expect(await screen.findByRole('alert')).toHaveTextContent('Email must be valid');
    expect(screen.getByLabelText(/email/i)).toHaveAttribute('aria-invalid', 'true');
  });
});
