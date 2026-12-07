import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import App from '../src/App.jsx';

const server = setupServer(
  http.post('*/api/purchases', async ({ request }) => {
    const body = await request.json();
    if (body.quantity > 5) {
      return HttpResponse.json(
        { status: 'error', message: 'Stok buku tersisa hanya 5' },
        { status: 409 }
      );
    }
    return HttpResponse.json(
      { status: 'success', data: { purchase: { reference_code: 'PUR-0042' } } },
      { status: 201 }
    );
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('Mini purchase flow', () => {
  it('updates formatted total automatically and displays reference code on 201', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByTestId('qty-input');
    await user.clear(input);
    await user.type(input, '3');

    expect(screen.getByTestId('total-display')).toHaveTextContent('Rp 75.000');

    await user.click(screen.getByTestId('order-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('order-success')).toHaveTextContent('PUR-0042');
    });
  });

  it('displays 409 conflict error message when stock is insufficient', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByTestId('qty-input');
    await user.clear(input);
    await user.type(input, '10');

    await user.click(screen.getByTestId('order-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('order-error')).toHaveTextContent('Stok buku tersisa hanya 5');
    });
  });
});
