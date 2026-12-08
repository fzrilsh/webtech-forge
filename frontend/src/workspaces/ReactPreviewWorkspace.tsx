import { useEffect, useRef, useState } from 'react';
import * as ReactLib from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as RouterDom from 'react-router-dom';
import { transform } from 'sucrase';
import { Send, RotateCcw, Lock, RefreshCw } from 'lucide-react';
import { CodeEditor } from '../components/editor/CodeEditor';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { ChallengeDetail, PreviewMockRoute } from '../types/api';

interface ReactPreviewWorkspaceProps {
  challenge: ChallengeDetail;
  files: Record<string, string>;
  theme: 'dark' | 'light';
  submitting: boolean;
  onChangeFile: (path: string, content: string) => void;
  onResetFiles: () => void;
  onSubmit: () => void;
}

function buildMockAxios(routes: PreviewMockRoute[]) {
  const dispatch = async (method: string, url: string, data?: unknown) => {
    const cleanPath = url.split('?')[0];
    const match = routes.find(
      (r) => r.method.toUpperCase() === method.toUpperCase() && r.path === cleanPath
    );

    if (!match) {
      return { status: 404, data: { status: 'error', message: 'Not found' } };
    }

    if (match.validateFields && data && typeof data === 'object') {
      const errors: Record<string, string[]> = {};
      for (const f of match.validateFields) {
        const val = (data as Record<string, unknown>)[f];
        if (!val || String(val).trim() === '') {
          errors[f] = [`Kolom ${f} wajib diisi.`];
        }
      }
      if (Object.keys(errors).length > 0) {
        const err = new Error('Validation failed') as Error & {
          response?: { status: number; data: unknown };
        };
        err.response = {
          status: 422,
          data: { status: 'error', message: 'Invalid request data', errors },
        };
        throw err;
      }
    }

    if (match.status >= 400) {
      const err = new Error('Request failed') as Error & {
        response?: { status: number; data: unknown };
      };
      err.response = { status: match.status, data: match.body };
      throw err;
    }

    return { status: match.status, data: match.body };
  };

  return {
    get: (url: string) => dispatch('GET', url),
    post: (url: string, data?: unknown) => dispatch('POST', url, data),
    put: (url: string, data?: unknown) => dispatch('PUT', url, data),
    delete: (url: string) => dispatch('DELETE', url),
  };
}

export function ReactPreviewWorkspace({
  challenge,
  files,
  theme,
  submitting,
  onChangeFile,
  onResetFiles,
  onSubmit,
}: ReactPreviewWorkspaceProps) {
  const editableList = challenge.editableFiles || [];
  const referenceEntries = Object.entries(challenge.referenceFiles || {});
  const allTabs = [
    ...editableList.map((path) => ({ path, readOnly: false })),
    ...referenceEntries.map(([path]) => ({ path, readOnly: true })),
  ];

  const [activePath, setActivePath] = useState<string>(allTabs[0]?.path || '');
  const [confirmReset, setConfirmReset] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [previewTick, setPreviewTick] = useState(0);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const previewRootRef = useRef<Root | null>(null);

  const activeTab = allTabs.find((t) => t.path === activePath) || allTabs[0];
  const currentContent = activeTab
    ? activeTab.readOnly
      ? challenge.referenceFiles[activeTab.path] || ''
      : files[activeTab.path] ?? challenge.starterFiles[activeTab.path] ?? ''
    : '';

  useEffect(() => {
    const timer = setTimeout(() => {
      renderPreview();
    }, 280);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files, previewTick, theme]);

  useEffect(() => {
    return () => {
      if (previewRootRef.current) {
        try {
          previewRootRef.current.unmount();
        } catch {
          // ignore
        }
        previewRootRef.current = null;
      }
    };
  }, []);

  const renderPreview = () => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const doc = iframe.contentDocument;
    if (!doc) return;

    // Initialize isolated iframe document once
    if (!doc.getElementById('preview-root')) {
      doc.open();
      doc.write(`<!doctype html>
<html>
  <head>
    <style>
      body {
        margin: 0;
        padding: 16px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        line-height: 1.5;
        background: ${theme === 'dark' ? '#181c24' : '#ffffff'};
        color: ${theme === 'dark' ? '#e5e9f0' : '#242933'};
      }
      input, button, select {
        font-family: inherit;
        font-size: 13.5px;
        padding: 6px 10px;
        border-radius: 5px;
        border: 1px solid ${theme === 'dark' ? '#3d4554' : '#ccc'};
        background: ${theme === 'dark' ? '#232833' : '#fff'};
        color: inherit;
      }
      button { cursor: pointer; margin-top: 8px; }
      label { display: block; margin-top: 10px; margin-bottom: 4px; font-weight: 500; }
      .container { max-width: 560px; }
    </style>
  </head>
  <body><div id="preview-root"></div></body>
</html>`);
      doc.close();
    }

    const mountNode = doc.getElementById('preview-root');
    if (!mountNode) return;

    try {
      const mergedFiles: Record<string, string> = {
        ...challenge.starterFiles,
        ...files,
      };
      const mockRoutes = challenge.editorHints?.previewMocks?.routes || [];
      const mockAxios = buildMockAxios(mockRoutes);

      // Safe MemoryRouter wrapper so preview navigation never alters parent URL
      const SafeBrowserRouter = ({ children }: { children?: ReactLib.ReactNode }) =>
        ReactLib.createElement(RouterDom.MemoryRouter, null, children);

      const moduleCache: Record<string, Record<string, unknown>> = {};

      const resolveModule = (specifier: string): Record<string, unknown> => {
        if (specifier === 'react') return ReactLib as unknown as Record<string, unknown>;
        if (specifier === 'axios') return { default: mockAxios, ...mockAxios };
        if (specifier === 'react-router-dom') {
          return {
            ...RouterDom,
            BrowserRouter: SafeBrowserRouter,
          };
        }

        // Resolve relative imports inside src/
        const clean = specifier.replace(/^\.\//, 'src/').replace(/^\.\.\//, '');
        const candidates = [clean, `${clean}.js`, `${clean}.jsx`, `${clean}.ts`, `${clean}.tsx`];
        const targetKey = candidates.find((c) => mergedFiles[c] !== undefined);
        if (!targetKey) {
          throw new Error(`Module '${specifier}' tidak ditemukan di preview.`);
        }
        if (moduleCache[targetKey]) return moduleCache[targetKey];

        const compiled = transform(mergedFiles[targetKey], {
          transforms: ['jsx', 'typescript', 'imports'],
          jsxRuntime: 'classic',
        }).code;

        const mod: { exports: Record<string, unknown> } = { exports: {} };
        moduleCache[targetKey] = mod.exports;
        const fn = new Function('require', 'module', 'exports', 'React', compiled);
        fn(resolveModule, mod, mod.exports, ReactLib);
        moduleCache[targetKey] = mod.exports;
        return mod.exports;
      };

      const appMod = resolveModule('./App.jsx');
      const AppComponent = (appMod.default || appMod) as ReactLib.ComponentType;

      if (!previewRootRef.current) {
        previewRootRef.current = createRoot(mountNode);
      }
      previewRootRef.current.render(ReactLib.createElement(AppComponent));
      setPreviewError('');
    } catch (err) {
      setPreviewError(err instanceof Error ? err.message : 'Gagal merender preview React.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Top Tabs + Submit */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: 'var(--bg-panel)',
          borderBottom: '1px solid var(--border-subtle)',
          paddingRight: 12,
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', overflowX: 'auto', flex: 1 }}>
          {allTabs.map((tab) => {
            const isActive = activeTab?.path === tab.path;
            return (
              <button
                key={tab.path}
                type="button"
                onClick={() => setActivePath(tab.path)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '10px 14px',
                  border: 'none',
                  borderRight: '1px solid var(--border-subtle)',
                  borderBottom: isActive ? '2px solid var(--accent)' : '2px solid transparent',
                  backgroundColor: isActive ? 'var(--bg-code)' : 'transparent',
                  color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 12.5,
                  whiteSpace: 'nowrap',
                }}
              >
                {tab.readOnly && <Lock size={12} color="var(--text-muted)" />}
                <span>{tab.path}</span>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: '6px 10px', fontSize: 12.5 }}
            onClick={() => setConfirmReset(true)}
          >
            <RotateCcw size={14} />
            <span>Reset</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={submitting}
            onClick={onSubmit}
            style={{ padding: '6px 14px', fontSize: 13 }}
          >
            <Send size={14} />
            <span>{submitting ? 'Memeriksa...' : 'Periksa Jawaban'}</span>
          </button>
        </div>
      </div>

      {/* Editor (top) + Live Preview (bottom) */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <div style={{ flex: 1.25, minHeight: 220 }}>
          {activeTab && (
            <CodeEditor
              filePath={activeTab.path}
              modelScope={challenge.id}
              value={currentContent}
              readOnly={activeTab.readOnly}
              theme={theme}
              onChange={(val) => {
                if (!activeTab.readOnly) {
                  onChangeFile(activeTab.path, val);
                }
              }}
              onSubmit={onSubmit}
            />
          )}
        </div>

        <div
          style={{
            flex: 0.9,
            minHeight: 190,
            display: 'flex',
            flexDirection: 'column',
            borderTop: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-panel)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '6px 12px',
              borderBottom: '1px solid var(--border-subtle)',
              fontSize: 12,
              color: 'var(--text-secondary)',
            }}
          >
            <span>Pratinjau Langsung Komponen</span>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '3px 8px', fontSize: 12 }}
              onClick={() => {
                previewRootRef.current = null;
                if (iframeRef.current?.contentDocument) {
                  iframeRef.current.contentDocument.body.innerHTML = '';
                }
                setPreviewTick((t) => t + 1);
              }}
            >
              <RefreshCw size={12} />
              <span>Muat Ulang Preview</span>
            </button>
          </div>

          {previewError ? (
            <pre
              style={{
                margin: 12,
                padding: 10,
                backgroundColor: 'var(--status-fail-soft)',
                color: 'var(--status-fail)',
                borderRadius: 'var(--radius-sm)',
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
                whiteSpace: 'pre-wrap',
              }}
            >
              {previewError}
            </pre>
          ) : (
            <iframe
              ref={iframeRef}
              title="Pratinjau React"
              style={{ width: '100%', flex: 1, border: 'none' }}
            />
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Kembalikan Kode Awal?"
        message="Semua perubahan kode React di latihan ini akan dikembalikan ke kondisi awal."
        confirmLabel="Ya, Kembalikan"
        destructive
        onConfirm={() => {
          setConfirmReset(false);
          onResetFiles();
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
