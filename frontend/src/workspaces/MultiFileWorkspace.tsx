import { useState } from 'react';
import { Send, RotateCcw, Lock } from 'lucide-react';
import { CodeEditor } from '../components/editor/CodeEditor';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { ChallengeDetail } from '../types/api';

interface MultiFileWorkspaceProps {
  challenge: ChallengeDetail;
  files: Record<string, string>;
  theme: 'dark' | 'light';
  submitting: boolean;
  onChangeFile: (path: string, content: string) => void;
  onResetFiles: () => void;
  onSubmit: () => void;
}

export function MultiFileWorkspace({
  challenge,
  files,
  theme,
  submitting,
  onChangeFile,
  onResetFiles,
  onSubmit,
}: MultiFileWorkspaceProps) {
  const editableList = challenge.editableFiles || [];
  const referenceEntries = Object.entries(challenge.referenceFiles || {});
  const allTabs = [
    ...editableList.map((path) => ({ path, readOnly: false })),
    ...referenceEntries.map(([path]) => ({ path, readOnly: true })),
  ];

  const [activePath, setActivePath] = useState<string>(allTabs[0]?.path || '');
  const [confirmReset, setConfirmReset] = useState(false);

  const activeTab = allTabs.find((t) => t.path === activePath) || allTabs[0];
  const currentContent = activeTab
    ? activeTab.readOnly
      ? challenge.referenceFiles[activeTab.path] || ''
      : files[activeTab.path] ?? challenge.starterFiles[activeTab.path] ?? ''
    : '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* File Tabs + Actions */}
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
            const label = tab.path.split('/').slice(-2).join('/');
            return (
              <button
                key={tab.path}
                type="button"
                onClick={() => setActivePath(tab.path)}
                title={tab.path}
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
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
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

      {/* Sub-bar with full path & shortcut hint */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '5px 14px',
          backgroundColor: 'var(--bg-canvas)',
          borderBottom: '1px solid var(--border-subtle)',
          fontSize: 12,
          color: 'var(--text-muted)',
        }}
      >
        <span style={{ fontFamily: 'var(--font-mono)' }}>
          {activeTab?.path} {activeTab?.readOnly ? '(Hanya-Baca)' : ''}
        </span>
        <span>Ctrl+Space saran method · Tab indent otomatis · Ctrl+Shift+Enter periksa</span>
      </div>

      <div style={{ flex: 1, minHeight: 320 }}>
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

      <ConfirmDialog
        open={confirmReset}
        title="Kembalikan Kode Awal?"
        message="Semua file Laravel yang sudah Anda edit di latihan ini akan dikembalikan ke kode awal."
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
