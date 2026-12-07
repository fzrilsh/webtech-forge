import * as monaco from 'monaco-editor';
import { loader } from '@monaco-editor/react';
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker';
import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';
import cssWorker from 'monaco-editor/esm/vs/language/css/css.worker?worker';
import htmlWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker';

let initialized = false;

export function ensureMonacoSetup(): void {
  if (initialized) return;
  initialized = true;

  (self as unknown as { MonacoEnvironment: monaco.Environment }).MonacoEnvironment = {
    getWorker(_moduleId: string, label: string) {
      if (label === 'json') return new jsonWorker();
      if (label === 'css' || label === 'scss' || label === 'less') return new cssWorker();
      if (label === 'html' || label === 'handlebars' || label === 'razor') return new htmlWorker();
      if (label === 'typescript' || label === 'javascript') return new tsWorker();
      return new editorWorker();
    },
  };

  loader.config({ monaco });

  monaco.editor.defineTheme('webtech-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '6C7689', fontStyle: 'italic' },
      { token: 'keyword', foreground: '7AA2F7' },
      { token: 'string', foreground: '9ECE6A' },
      { token: 'number', foreground: 'E0AF68' },
      { token: 'variable', foreground: 'C0CAF5' },
      { token: 'type', foreground: '7DCFFF' },
    ],
    colors: {
      'editor.background': '#12151B',
      'editor.foreground': '#E5E9F0',
      'editorLineNumber.foreground': '#565F73',
      'editorLineNumber.activeForeground': '#9AA3B2',
      'editor.lineHighlightBackground': '#1B2029',
      'editorCursor.foreground': '#6B9EF2',
      'editor.selectionBackground': '#2B3A55',
      'editorSuggestWidget.background': '#1C2028',
      'editorSuggestWidget.border': '#2E3440',
      'editorSuggestWidget.selectedBackground': '#273144',
      'editorHoverWidget.background': '#1C2028',
      'editorHoverWidget.border': '#2E3440',
    },
  });

  monaco.editor.defineTheme('webtech-light', {
    base: 'vs',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '7A8291', fontStyle: 'italic' },
      { token: 'keyword', foreground: '2D63C8' },
      { token: 'string', foreground: '247A4B' },
      { token: 'number', foreground: '9C6B14' },
    ],
    colors: {
      'editor.background': '#FAF9F5',
      'editor.foreground': '#242933',
      'editorLineNumber.foreground': '#9AA1AF',
      'editorLineNumber.activeForeground': '#242933',
      'editor.lineHighlightBackground': '#F1EFE8',
      'editorCursor.foreground': '#2D63C8',
      'editor.selectionBackground': '#D7E3F8',
      'editorSuggestWidget.background': '#FDFCFA',
      'editorSuggestWidget.border': '#DCD9D0',
      'editorSuggestWidget.selectedBackground': '#E6EEFA',
    },
  });
}
