import type { ReactNode } from 'react';
import { Logo } from './Logo';

/** Split-screen layout for login and registration. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-700 via-purple-700 to-fuchsia-600 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Logo light />
        <div className="relative z-10 max-w-md space-y-4">
          <h2 className="text-4xl font-extrabold leading-tight">Live music, big games, bold ideas.</h2>
          <p className="text-lg text-indigo-100">Find what's on, grab your seats in seconds, and manage every booking in one place.</p>
        </div>
        <p className="text-sm text-indigo-200">🎟️ Seats are held atomically, so nobody gets oversold.</p>
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-32 left-10 h-80 w-80 rounded-full bg-fuchsia-400/30 blur-3xl" />
      </div>
      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-2 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
