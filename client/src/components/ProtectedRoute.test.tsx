import { screen } from '@testing-library/react';
import { adminSession, renderWithProviders, userSession } from '../test/renderWithProviders';
import { ProtectedRoute } from './ProtectedRoute';

const loginPage = { '/login': <p>Login page</p>, '/': <p>Home page</p> };

describe('ProtectedRoute', () => {
  it('redirects anonymous visitors to the login page', () => {
    renderWithProviders(<ProtectedRoute><p>Secret</p></ProtectedRoute>, { route: '/bookings', path: '/bookings', extraRoutes: loginPage });

    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('renders the page for a logged-in user', () => {
    renderWithProviders(<ProtectedRoute><p>Secret</p></ProtectedRoute>, { route: '/bookings', path: '/bookings', session: userSession });

    expect(screen.getByText('Secret')).toBeInTheDocument();
  });

  it('keeps regular users out of admin-only pages', () => {
    renderWithProviders(<ProtectedRoute adminOnly><p>Admin</p></ProtectedRoute>, {
      route: '/admin',
      path: '/admin',
      session: userSession,
      extraRoutes: loginPage,
    });

    expect(screen.getByText('Home page')).toBeInTheDocument();
  });

  it('lets admins into admin-only pages', () => {
    renderWithProviders(<ProtectedRoute adminOnly><p>Admin</p></ProtectedRoute>, {
      route: '/admin',
      path: '/admin',
      session: adminSession,
    });

    expect(screen.getByText('Admin')).toBeInTheDocument();
  });
});
