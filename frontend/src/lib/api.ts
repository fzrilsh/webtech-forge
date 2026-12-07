import type { EvaluationResult, SubmissionRecord } from '../types/api';

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;

  constructor(status: number, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.message || 'Terjadi kesalahan saat menghubungi server.',
      data?.fields
    );
  }

  return data as T;
}

export function subscribeSubmission(
  submissionId: string,
  onUpdate: (result: EvaluationResult) => void,
  onError: (message: string) => void
): () => void {
  let closed = false;
  const es = new EventSource(`/api/submissions/${submissionId}/stream`, {
    withCredentials: true,
  });

  const handleTerminal = (sub: SubmissionRecord) => {
    const mapped: EvaluationResult = {
      submissionId: sub.id,
      status: sub.status,
      score: sub.score,
      maxScore: sub.maxScore,
      executionTimeMs: sub.executionTimeMs,
      rubricResults: sub.rubricResults || [],
      runtimeOutput: sub.runtimeOutput || {},
    };
    onUpdate(mapped);
    if (['passed', 'partial', 'failed', 'error', 'timeout'].includes(sub.status)) {
      closed = true;
      es.close();
    }
  };

  es.addEventListener('update', (ev: MessageEvent) => {
    try {
      const parsed = JSON.parse(ev.data) as SubmissionRecord;
      handleTerminal(parsed);
    } catch {
      // ignore parse issue
    }
  });

  es.onerror = () => {
    if (closed) return;
    es.close();
    // Polling fallback if SSE drops behind proxy
    const poll = async (attempt: number) => {
      if (closed || attempt > 20) {
        if (!closed) onError('Koneksi pemantauan terputus. Muat ulang riwayat untuk melihat hasil.');
        return;
      }
      try {
        const res = await apiRequest<{ submission: SubmissionRecord }>(`/api/submissions/${submissionId}`);
        handleTerminal(res.submission);
        if (!['passed', 'partial', 'failed', 'error', 'timeout'].includes(res.submission.status)) {
          setTimeout(() => poll(attempt + 1), 1000);
        }
      } catch {
        setTimeout(() => poll(attempt + 1), 1500);
      }
    };
    setTimeout(() => poll(0), 600);
  };

  return () => {
    closed = true;
    es.close();
  };
}
