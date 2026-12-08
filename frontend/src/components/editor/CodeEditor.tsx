import { useEffect, useRef } from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';
import { ensureMonacoSetup } from './monacoSetup';
import { applySmartTab } from './smartIndent';
import { registerPHPLaravelProvider } from './providers/phpLaravelProvider';
import { registerSQLProvider, updateSQLSchemaHints } from './providers/sqlProvider';
import { registerReactTSProvider } from './providers/reactTsProvider';
import type { SchemaTable } from '../../types/api';

ensureMonacoSetup();

interface CodeEditorProps {
  filePath: string;
  modelScope?: string;
  value: string;
  readOnly?: boolean;
  theme: 'dark' | 'light';
  sqlSchema?: SchemaTable[];
  onChange: (nextValue: string) => void;
  onRun?: () => void;
  onSubmit?: () => void;
}

function detectLanguage(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.sql')) return 'sql';
  if (lower.endsWith('.php')) return 'php';
  if (lower.endsWith('.jsx') || lower.endsWith('.js')) return 'javascript';
  if (lower.endsWith('.tsx') || lower.endsWith('.ts')) return 'typescript';
  if (lower.endsWith('.html')) return 'html';
  if (lower.endsWith('.css')) return 'css';
  if (lower.endsWith('.json')) return 'json';
  return 'plaintext';
}

export function CodeEditor({
  filePath,
  modelScope,
  value,
  readOnly = false,
  theme,
  sqlSchema,
  onChange,
  onRun,
  onSubmit,
}: CodeEditorProps) {
  const modelPath = modelScope ? `${modelScope}/${filePath}` : filePath;
  const onRunRef = useRef(onRun);
  const onSubmitRef = useRef(onSubmit);
  const latestRef = useRef({ readOnly, onChange, modelPath });
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  onRunRef.current = onRun;
  onSubmitRef.current = onSubmit;
  latestRef.current = { readOnly, onChange, modelPath };

  useEffect(() => {
    registerPHPLaravelProvider();
    registerSQLProvider();
    registerReactTSProvider();
  }, []);

  useEffect(() => {
    updateSQLSchemaHints(sqlSchema);
  }, [sqlSchema]);

  const lang = detectLanguage(filePath);
  const tabSize = lang === 'php' ? 4 : 2;

  const handleMount: OnMount = (editor, m) => {
    editorRef.current = editor;

    // Ctrl+Space (Windows/Linux/macOS) & Cmd+Space manual IntelliSense trigger
    editor.addCommand(m.KeyMod.WinCtrl | m.KeyCode.Space, () => {
      editor.trigger('keyboard', 'editor.action.triggerSuggest', {});
    });

    // Smart Tab: jump straight to target block indent when at start/under-indented line,
    // while preserving Tab-to-accept when suggestion widget is open
    editor.addCommand(
      m.KeyCode.Tab,
      () => {
        if (latestRef.current.readOnly) return;
        applySmartTab(editor);
      },
      'editorTextFocus && !suggestWidgetVisible'
    );

    // Undo / Redo standard shortcuts
    editor.addCommand(m.KeyMod.CtrlCmd | m.KeyCode.KeyZ, () => {
      editor.trigger('keyboard', 'undo', null);
    });
    editor.addCommand(m.KeyMod.CtrlCmd | m.KeyMod.Shift | m.KeyCode.KeyZ, () => {
      editor.trigger('keyboard', 'redo', null);
    });
    editor.addCommand(m.KeyMod.CtrlCmd | m.KeyCode.KeyY, () => {
      editor.trigger('keyboard', 'redo', null);
    });

    // Execution shortcuts: Ctrl+Enter (Run) & Ctrl+Shift+Enter (Submit)
    editor.addCommand(m.KeyMod.CtrlCmd | m.KeyCode.Enter, () => {
      onRunRef.current?.();
    });
    editor.addCommand(m.KeyMod.CtrlCmd | m.KeyMod.Shift | m.KeyCode.Enter, () => {
      onSubmitRef.current?.();
    });
  };

  return (
    <Editor
      height="100%"
      path={modelPath}
      language={lang}
      value={value}
      theme={theme === 'dark' ? 'webtech-dark' : 'webtech-light'}
      onChange={(next, ev) => {
        const cur = latestRef.current;
        if (cur.readOnly || next === undefined || ev?.isFlush) return;
        const activeUriPath = editorRef.current?.getModel()?.uri.path || '';
        const expectedSuffix = cur.modelPath.startsWith('/') ? cur.modelPath : `/${cur.modelPath}`;
        if (activeUriPath && activeUriPath !== cur.modelPath && !activeUriPath.endsWith(expectedSuffix)) {
          return;
        }
        cur.onChange(next);
      }}
      onMount={handleMount}
      options={{
        readOnly,
        fontSize: 13.5,
        fontFamily: "'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
        lineHeight: 22,
        tabSize,
        insertSpaces: true,
        detectIndentation: false,
        autoIndent: 'full',
        formatOnPaste: true,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        smoothScrolling: true,
        wordWrap: 'on',
        automaticLayout: true,
        bracketPairColorization: { enabled: true },
        // Non-intrusive IntelliSense: only accept suggestion on Enter or Tab
        acceptSuggestionOnCommitCharacter: false,
        acceptSuggestionOnEnter: 'on',
        tabCompletion: 'off',
        quickSuggestions: {
          other: true,
          strings: false,
          comments: false,
        },
        suggestOnTriggerCharacters: true,
        parameterHints: { enabled: true },
        padding: { top: 12, bottom: 12 },
      }}
    />
  );
}
