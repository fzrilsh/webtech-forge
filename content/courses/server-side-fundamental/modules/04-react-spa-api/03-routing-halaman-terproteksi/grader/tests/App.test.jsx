import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../src/App.jsx';

beforeEach(() => {
  localStorage.clear();
  window.history.pushState({}, '', '/');
});

describe('Protected routes', () => {
  it('redirects unauthenticated user from /dashboard to /login', () => {
    window.history.pushState({}, '', '/dashboard');
    render(<App />);

    expect(screen.getByTestId('login-page')).toBeInTheDocument();
  });

  it('allows authenticated user to access /dashboard after login', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/login');
    render(<App />);

    await user.click(screen.getByTestId('login-btn'));

    expect(localStorage.getItem('auth_token')).toBe('demo-token');
    expect(screen.getByTestId('dashboard-page')).toBeInTheDocument();
  });
});
