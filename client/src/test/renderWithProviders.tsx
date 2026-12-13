import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { AuthResponse } from '../api/types';
import { AuthProvider, AUTH_STORAGE_KEY } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';

interface Options {
  route?: string;
  path?: string;
  session?: AuthResponse | null;
  extraRoutes?: Record<string, ReactElement>;
}

/** Renders a page inside the real providers and a memory router. */
export function renderWithProviders(ui: ReactElement, { route = '/', path = '/', session = null, extraRoutes = {} }: Options = {}) {
  localStorage.clear();
  if (session) localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path={path} element={ui} />
            {Object.entries(extraRoutes).map(([routePath, element]) => (
              <Route key={routePath} path={routePath} element={element} />
            ))}
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

export const userSession: AuthResponse = {
  token: 'user-token',
  user: { id: 'u1', name: 'Asha', email: 'asha@example.com', role: 'user' },
};

export const adminSession: AuthResponse = {
  token: 'admin-token',
  user: { id: 'a1', name: 'Admin', email: 'admin@example.com', role: 'admin' },
};
