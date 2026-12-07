import * as monaco from 'monaco-editor';

/**
 * Computes the target indentation spaces for a given 1-based lineNumber by
 * analyzing enclosing brace/paren/bracket balance and previous non-empty lines.
 * Pressing Tab once on an empty or under-indented line jumps straight to this column.
 */
export function computeTargetIndent(model: monaco.editor.ITextModel, lineNumber: number, tabSize: number): number {
  const currentLine = model.getLineContent(lineNumber);
  const currentTrimmed = currentLine.trim();

  // Scan backwards for nearest non-empty line
  let prevLineNum = lineNumber - 1;
  while (prevLineNum >= 1 && model.getLineContent(prevLineNum).trim() === '') {
    prevLineNum--;
  }

  if (prevLineNum < 1) {
    return 0;
  }

  const prevLine = model.getLineContent(prevLineNum);
  const prevIndentMatch = prevLine.match(/^(\s*)/);
  const prevIndent = prevIndentMatch ? prevIndentMatch[1].replace(/\t/g, ' '.repeat(tabSize)).length : 0;
  const prevTrimmed = prevLine.trim();

  let target = prevIndent;

  // Increase indent if previous line opens a block or SQL/HTML/JSX structure
  const opensBlock =
    /[{(\[]\s*$/.test(prevTrimmed) ||
    /\b(BEGIN|THEN|CASE)\s*$/i.test(prevTrimmed) ||
    /=>\s*$/.test(prevTrimmed) ||
    /<[A-Za-z][A-Za-z0-9.]*[^>]*[^/]>\s*$/.test(prevTrimmed);

  if (opensBlock) {
    target += tabSize;
  }

  // Decrease indent if current line starts with a closing token
  if (/^[}\])]/.test(currentTrimmed) || /^<\//.test(currentTrimmed)) {
    target = Math.max(0, target - tabSize);
  }

  return target;
}

export function applySmartTab(editor: monaco.editor.IStandaloneCodeEditor): void {
  const model = editor.getModel();
  const selection = editor.getSelection();
  if (!model || !selection) return;

  const tabSize = model.getOptions().tabSize || 2;
  const unit = ' '.repeat(tabSize);

  // If multiple lines selected, indent each selected line
  if (selection.startLineNumber !== selection.endLineNumber) {
    const edits: monaco.editor.IIdentifiedSingleEditOperation[] = [];
    for (let ln = selection.startLineNumber; ln <= selection.endLineNumber; ln++) {
      edits.push({
        range: new monaco.Range(ln, 1, ln, 1),
        text: unit,
      });
    }
    editor.executeEdits('smart-tab-multi', edits);
    return;
  }

  const lineNum = selection.positionLineNumber;
  const col = selection.positionColumn;
  const line = model.getLineContent(lineNum);
  const leadingMatch = line.match(/^(\s*)/);
  const leadingSpaces = leadingMatch ? leadingMatch[1].length : 0;

  // Only perform smart jump if cursor is within leading whitespace (or line is blank)
  if (col - 1 <= leadingSpaces) {
    const target = computeTargetIndent(model, lineNum, tabSize);
    if (leadingSpaces < target) {
      const nextSpaces = ' '.repeat(target);
      editor.executeEdits(
        'smart-tab-jump',
        [
          {
            range: new monaco.Range(lineNum, 1, lineNum, leadingSpaces + 1),
            text: nextSpaces,
          },
        ],
        [new monaco.Selection(lineNum, target + 1, lineNum, target + 1)]
      );
      return;
    }
  }

  // Otherwise insert normal tab spaces at cursor
  const spacesToNextStop = tabSize - ((col - 1) % tabSize);
  const insertText = ' '.repeat(spacesToNextStop);
  editor.executeEdits('smart-tab-insert', [
    {
      range: new monaco.Range(lineNum, col, lineNum, col),
      text: insertText,
    },
  ]);
}
