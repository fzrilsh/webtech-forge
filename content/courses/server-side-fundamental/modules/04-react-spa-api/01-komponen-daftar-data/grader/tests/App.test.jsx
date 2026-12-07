import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import App from '../src/App.jsx';

const server = setupServer(
  http.get('*/api/books', () => {
    return HttpResponse.json({
      status: 'success',
      data: {
        books: [
          { id: 1, title: 'Dasar Web Modern', author: 'Andi', stock: 5 },
          { id: 2, title: 'Belajar SQL Praktis', author: 'Siti', stock: 12 },
        ],
      },
    });
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('Book list component', () => {
  it('shows loading state initially and renders books with data-testid', async () => {
    render(<App />);

    expect(screen.getByTestId('loading-state')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId('book-list')).toBeInTheDocument();
    });

    const items = screen.getAllByTestId('book-item');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Dasar Web Modern');
    expect(items[1]).toHaveTextContent('Belajar SQL Praktis');
  });

  it('renders empty state when api returns no books', async () => {
    server.use(
      http.get('*/api/books', () => {
        return HttpResponse.json({
          status: 'success',
          data: { books: [] },
        });
      })
    );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('empty-state')).toBeInTheDocument();
    });
  });
});
