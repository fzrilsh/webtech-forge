import React from 'react';
import { createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import App from '../src/App.jsx';

let sectionsDB = [];
let lastReorderIds = null;

const server = setupServer(
  http.get('*/api/sections', () => {
    return HttpResponse.json({
      status: 'success',
      data: { sections: sectionsDB },
    });
  }),
  http.put('*/api/sections/reorder', async ({ request }) => {
    const body = await request.json();
    lastReorderIds = body.section_ids || null;
    if (Array.isArray(lastReorderIds)) {
      const byId = new Map(sectionsDB.map((s) => [s.id, s]));
      sectionsDB = lastReorderIds
        .filter((id) => byId.has(id))
        .map((id, idx) => ({ ...byId.get(id), sort_order: idx + 1 }));
    }
    return HttpResponse.json({
      status: 'success',
      data: { sections: sectionsDB },
    });
  })
);

function makeDataTransfer() {
  const store = {};
  return {
    effectAllowed: 'move',
    dropEffect: 'move',
    setData(key, val) {
      store[key] = String(val);
    },
    getData(key) {
      return store[key] || '';
    },
    clearData() {
      for (const k of Object.keys(store)) delete store[k];
    },
  };
}

function dragAndDrop(sourceEl, targetEl) {
  const dt = makeDataTransfer();
  fireEvent.dragStart(sourceEl, { dataTransfer: dt });
  fireEvent.dragOver(targetEl, { dataTransfer: dt });
  fireEvent.drop(targetEl, { dataTransfer: dt });
  fireEvent.dragEnd(sourceEl, { dataTransfer: dt });
}

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  lastReorderIds = null;
  sectionsDB = [
    { id: 1, title: 'Hero Banner', type: 'hero', sort_order: 1 },
    { id: 2, title: 'Fitur Utama', type: 'features', sort_order: 2 },
    { id: 3, title: 'Footer', type: 'footer', sort_order: 3 },
  ];
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('Webpage builder drag and drop ordering', () => {
  it('loads and renders draggable section items in order', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getAllByTestId('section-item')).toHaveLength(3);
    });

    const items = screen.getAllByTestId('section-item');
    expect(items[0]).toHaveAttribute('draggable', 'true');
    expect(items[0]).toHaveTextContent('Hero Banner');
    expect(items[1]).toHaveTextContent('Fitur Utama');
    expect(items[2]).toHaveTextContent('Footer');
  });

  it('calls preventDefault on dragOver so drop targets are enabled', async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.getAllByTestId('section-item')).toHaveLength(3);
    });

    const items = screen.getAllByTestId('section-item');
    const dt = makeDataTransfer();
    fireEvent.dragStart(items[0], { dataTransfer: dt });

    const dragOverEvent = createEvent.dragOver(items[2]);
    fireEvent(items[2], dragOverEvent);
    expect(dragOverEvent.defaultPrevented).toBe(true);
  });

  it('drags first section down onto last section and updates DOM order', async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.getAllByTestId('section-item')).toHaveLength(3);
    });

    const items = screen.getAllByTestId('section-item');
    dragAndDrop(items[0], items[2]);

    await waitFor(() => {
      const updated = screen.getAllByTestId('section-item');
      expect(updated[0]).toHaveTextContent('Fitur Utama');
      expect(updated[1]).toHaveTextContent('Footer');
      expect(updated[2]).toHaveTextContent('Hero Banner');
    });
  });

  it('drags last section up onto first section and persists order to API', async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.getAllByTestId('section-item')).toHaveLength(3);
    });

    const items = screen.getAllByTestId('section-item');
    dragAndDrop(items[2], items[0]);

    await waitFor(() => {
      const updated = screen.getAllByTestId('section-item');
      expect(updated[0]).toHaveTextContent('Footer');
      expect(updated[1]).toHaveTextContent('Hero Banner');
      expect(updated[2]).toHaveTextContent('Fitur Utama');
      expect(lastReorderIds).toEqual([3, 1, 2]);
      expect(screen.getByTestId('save-status')).toBeInTheDocument();
    });
  });
});
