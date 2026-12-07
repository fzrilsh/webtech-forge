import React from 'react';
import axios from 'axios';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.jsx';

let capturedTitle = null;
let capturedCoverName = null;
let origAppend = null;

const server = setupServer(
  http.post('*/api/posters', ({ request }) => {
    const ct = request.headers.get('content-type') || '';
    if (!ct.includes('multipart/form-data')) {
      return HttpResponse.json(
        { status: 'error', message: 'Request harus memakai multipart/form-data.' },
        { status: 422 }
      );
    }

    if (!capturedTitle || !String(capturedTitle).trim() || !capturedCoverName) {
      return HttpResponse.json(
        { status: 'error', message: 'Invalid request data', errors: { title: ['Judul wajib diisi.'] } },
        { status: 422 }
      );
    }

    return HttpResponse.json(
      {
        status: 'success',
        data: {
          poster: {
            id: 1,
            title: String(capturedTitle),
            cover_path: 'covers/poster.png',
            cover_url: 'http://localhost/storage/covers/poster.png',
          },
        },
      },
      { status: 201 }
    );
  })
);

function makeDummyFile(name, type, sizeBytes) {
  const bytes = new Uint8Array(sizeBytes);
  return new File([bytes], name, { type });
}

beforeAll(() => {
  axios.defaults.adapter = 'fetch';
  axios.defaults.baseURL = 'http://localhost';
  server.listen({ onUnhandledRequest: 'error' });
});

beforeEach(() => {
  capturedTitle = null;
  capturedCoverName = null;
  URL.createObjectURL = vi.fn(() => 'blob:http://localhost/preview-123');
  URL.revokeObjectURL = vi.fn();

  origAppend = FormData.prototype.append;
  vi.spyOn(FormData.prototype, 'append').mockImplementation(function (key, val, ...rest) {
    if (key === 'title') capturedTitle = val;
    if (key === 'cover' && val && typeof val === 'object') capturedCoverName = val.name;
    return origAppend.call(this, key, val, ...rest);
  });
});

afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});

afterAll(() => server.close());

describe('Image upload and live preview', () => {
  it('rejects non-image files and hides preview', async () => {
    render(<App />);
    const input = screen.getByTestId('file-input');
    const badFile = makeDummyFile('notes.txt', 'text/plain', 30 * 1024);

    fireEvent.change(input, { target: { files: [badFile] } });

    await waitFor(() => {
      expect(screen.getByTestId('file-error')).toHaveTextContent(/JPG|PNG|WebP|gambar/i);
    });
    expect(screen.queryByTestId('image-preview')).toBeNull();
  });

  it('rejects files smaller than 10KB or larger than 2MB', async () => {
    render(<App />);
    const input = screen.getByTestId('file-input');

    const tooSmall = makeDummyFile('tiny.png', 'image/png', 2048);
    fireEvent.change(input, { target: { files: [tooSmall] } });
    await waitFor(() => {
      expect(screen.getByTestId('file-error')).toHaveTextContent(/10 KB|2 MB|ukuran/i);
    });
    expect(screen.queryByTestId('image-preview')).toBeNull();

    const tooLarge = makeDummyFile('huge.jpg', 'image/jpeg', 3 * 1024 * 1024);
    fireEvent.change(input, { target: { files: [tooLarge] } });
    await waitFor(() => {
      expect(screen.getByTestId('file-error')).toHaveTextContent(/10 KB|2 MB|ukuran/i);
    });
    expect(screen.queryByTestId('image-preview')).toBeNull();
  });

  it('renders live image preview with object URL for valid image', async () => {
    render(<App />);
    const input = screen.getByTestId('file-input');
    const validImg = makeDummyFile('poster.png', 'image/png', 50 * 1024);

    fireEvent.change(input, { target: { files: [validImg] } });

    await waitFor(() => {
      const img = screen.getByTestId('image-preview');
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute('src', 'blob:http://localhost/preview-123');
    });
    expect(screen.queryByTestId('file-error')).toBeNull();
  });

  it('submits multipart FormData to POST /api/posters and shows success', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId('input-title'), 'Poster Lomba WebTech');
    const validImg = makeDummyFile('banner.webp', 'image/webp', 80 * 1024);
    fireEvent.change(screen.getByTestId('file-input'), { target: { files: [validImg] } });

    await waitFor(() => {
      expect(screen.getByTestId('image-preview')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('upload-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('upload-success')).toHaveTextContent('http://localhost/storage/covers/poster.png');
    });
    expect(capturedTitle).toBe('Poster Lomba WebTech');
    expect(capturedCoverName).toBe('banner.webp');
  });
});
