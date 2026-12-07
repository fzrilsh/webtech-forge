import * as monaco from 'monaco-editor';
import type { SchemaTable } from '../../../types/api';

const SQL_KEYWORDS = [
  'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'IN', 'BETWEEN', 'LIKE', 'IS NULL', 'IS NOT NULL',
  'ORDER BY', 'ASC', 'DESC', 'LIMIT', 'OFFSET', 'GROUP BY', 'HAVING',
  'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'ON', 'AS', 'DISTINCT',
  'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM',
  'CREATE TABLE', 'ALTER TABLE', 'DROP TABLE', 'PRIMARY KEY', 'AUTO_INCREMENT',
  'NOT NULL', 'UNIQUE', 'DEFAULT', 'CHECK', 'FOREIGN KEY', 'REFERENCES', 'ON DELETE CASCADE', 'ON DELETE RESTRICT',
  'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'COALESCE',
];

let currentSchema: SchemaTable[] = [];
let sqlRegistered = false;

export function updateSQLSchemaHints(schema?: SchemaTable[]): void {
  currentSchema = Array.isArray(schema) ? schema : [];
}

export function registerSQLProvider(): void {
  if (sqlRegistered) return;
  sqlRegistered = true;

  monaco.languages.registerCompletionItemProvider('sql', {
    triggerCharacters: ['.', ' '],
    provideCompletionItems(model, position) {
      const text = model.getValue();
      const lineUntil = model.getLineContent(position.lineNumber).slice(0, position.column - 1);
      const word = model.getWordUntilPosition(position);
      const range = new monaco.Range(position.lineNumber, word.startColumn, position.lineNumber, word.endColumn);

      // Build alias -> table map (e.g. FROM loans l -> l => loans)
      const aliasMap = new Map<string, SchemaTable>();
      for (const tbl of currentSchema) {
        aliasMap.set(tbl.name.toLowerCase(), tbl);
        const re = new RegExp(`\\b(?:FROM|JOIN)\\s+${tbl.name}\\s+(?:AS\\s+)?([a-zA-Z_][a-zA-Z0-9_]*)`, 'gi');
        let m: RegExpExecArray | null;
        while ((m = re.exec(text)) !== null) {
          aliasMap.set(m[1].toLowerCase(), tbl);
        }
      }

      // If typing after `alias.` or `table.`, suggest only that table's columns
      const dotMatch = lineUntil.match(/([a-zA-Z_][a-zA-Z0-9_]*)\.\w*$/);
      if (dotMatch) {
        const target = aliasMap.get(dotMatch[1].toLowerCase());
        if (target) {
          return {
            suggestions: target.columns.map((col) => ({
              label: col,
              kind: monaco.languages.CompletionItemKind.Field,
              insertText: col,
              detail: `Kolom di ${target.name}`,
              range,
            })),
          };
        }
      }

      const suggestions: monaco.languages.CompletionItem[] = [];

      for (const tbl of currentSchema) {
        suggestions.push({
          label: tbl.name,
          kind: monaco.languages.CompletionItemKind.Struct,
          insertText: tbl.name,
          detail: `Tabel (${tbl.columns.length} kolom)`,
          documentation: `Kolom: ${tbl.columns.join(', ')}`,
          range,
        });
        for (const col of tbl.columns) {
          suggestions.push({
            label: col,
            kind: monaco.languages.CompletionItemKind.Field,
            insertText: col,
            detail: `Kolom (${tbl.name})`,
            range,
          });
        }
      }

      for (const kw of SQL_KEYWORDS) {
        const isFunc = ['COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'COALESCE'].includes(kw);
        suggestions.push({
          label: kw,
          kind: isFunc ? monaco.languages.CompletionItemKind.Function : monaco.languages.CompletionItemKind.Keyword,
          insertText: isFunc ? `${kw}($1)` : kw,
          insertTextRules: isFunc ? monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet : undefined,
          detail: 'MySQL',
          range,
        });
      }

      return { suggestions };
    },
  });
}
