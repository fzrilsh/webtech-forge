import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import App from '../src/App.jsx';

const server = setupServer(
  http.post('*/api/books', async ({ request }) => {
    const body = await request.json();
    const errors = {};
    if (!body.title || !body.title.trim()) errors.title = ['Judul buku wajib diisi.'];
    if (!body.author || !body.author.trim()) errors.author = ['Nama penulis wajib diisi.'];
    if (Object.keys(errors).length > 0) {
      return HttpResponse.json(
        { status: 'error', message: 'Invalid request data', errors },
        { status: 422 }
      );
    }
    return HttpResponse.json(
      { status: 'success', data: { book: { id: 1, title: body.title, author: body.author } } },
      { status: 201 }
    );
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('Book form validation', () => {
  it('displays 422 field errors returned by the API', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId('submit-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('error-title')).toHaveTextContent('Judul buku wajib diisi.');
      expect(screen.getByTestId('error-author')).toHaveTextContent('Nama penulis wajib diisi.');
    });
  });

  it('submits valid data and shows success message', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId('input-title'), 'Belajar React');
    await user.type(screen.getByTestId('input-author'), 'Rina');
    await user.click(screen.getByTestId('submit-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('success-message')).toHaveTextContent('Buku berhasil ditambahkan');
    });
  });
});
