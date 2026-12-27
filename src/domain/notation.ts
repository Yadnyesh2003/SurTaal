import { resolveBol } from './bols';
import type { Taal } from './taals';

export type Stroke = string | null; // null is a rest
export type Cell = { strokes: Stroke[] };
export type Issue = { severity: 'error' | 'warning'; message: string; start: number; end: number };
export type ParseResult = { cells: Cell[]; issues: Issue[] };
type Options = { allowLanding?: boolean; checkVibhags?: boolean };
type Group = { count: number; start: number; end: number };

export function parseNotation(text: string, taal: Taal, options: Options = {}): ParseResult {
  const { allowLanding = false, checkVibhags = true } = options;
  const cells: Cell[] = [];
  const issues: Issue[] = [];
  const groups: Group[] = [{ count: 0, start: 0, end: 0 }];
  let bracket: { strokes: Stroke[]; start: number } | null = null;
  let nested = 0;
  let hasBars = false;

  const error = (message: string, start: number, end: number) => issues.push({ severity: 'error', message, start, end });
  const addCell = (strokes: Stroke[], start: number, end: number) => {
    cells.push({ strokes });
    const group = groups[groups.length - 1];
    if (group.count === 0) group.start = start;
    group.count++;
    group.end = end;
  };

  for (const match of text.matchAll(/[[\]|]|[^\s[\]|]+/g)) {
    const token = match[0];
    const start = match.index;
    const end = start + token.length;
    if (token === '[') {
      if (bracket) {
        nested++;
        error('Brackets cannot be nested', start, end);
      } else bracket = { strokes: [], start };
    } else if (token === ']') {
      if (nested > 0) nested--;
      else if (!bracket) error('Bracket was not opened', start, end);
      else {
        if (bracket.strokes.length === 0) error('Bracket is empty', bracket.start, end);
        else addCell(bracket.strokes, bracket.start, end);
        bracket = null;
      }
    } else if (token === '|') {
      if (bracket) error('A bar cannot be inside a bracket', start, end);
      else {
        hasBars = true;
        groups.push({ count: 0, start: end, end });
      }
    } else {
      const strokes: Stroke[] | null = token === 'S' ? [null] : resolveBol(token);
      if (!strokes) error(`Unknown bol "${token}"`, start, end);
      if (bracket) bracket.strokes.push(...(strokes ?? [null]));
      else addCell(strokes ?? [null], start, end);
    }
  }
  if (bracket) {
    error('Bracket is not closed', bracket.start, text.length);
    if (bracket.strokes.length) addCell(bracket.strokes, bracket.start, text.length);
  }

  if (checkVibhags && cells.length > 0) {
    const n = taal.vibhags.length;
    const landing = allowLanding && cells.length > taal.matras && cells.length % taal.matras === 1;
    if (hasBars) {
      groups.filter((g) => g.count > 0).forEach((g, i, all) => {
        const needs = taal.vibhags[i % n];
        const isLanding = landing && i === all.length - 1 && i % n === 0 && g.count === 1;
        if (g.count !== needs && !isLanding)
          issues.push({
            severity: 'warning', start: g.start, end: g.end,
            message: `Vibhag ${i + 1} has ${g.count} ${g.count === 1 ? 'beat' : 'beats'}, needs ${needs}`,
          });
      });
    }
    if (cells.length % taal.matras !== 0 && !landing)
      issues.push({
        severity: 'warning', start: 0, end: text.length,
        message: `${cells.length} ${cells.length === 1 ? 'beat' : 'beats'}, needs a multiple of ${taal.matras}`,
      });
  }
  return { cells, issues };
}

export function formatCell(cell: Cell): string {
  const words = cell.strokes.map((s) => s ?? 'S');
  return words.length === 1 ? words[0] : `[${words.join(' ')}]`;
}

/** Text with vibhag bars, one avartan per line. */
export function formatCells(cells: Cell[], taal: Taal): string {
  const lines: string[] = [];
  for (let from = 0; from < cells.length; from += taal.matras) {
    const parts: string[] = [];
    let i = from;
    for (const size of taal.vibhags) {
      const part = cells.slice(i, Math.min(i + size, from + taal.matras));
      if (part.length) parts.push(part.map(formatCell).join(' '));
      i += size;
    }
    lines.push(`| ${parts.join(' | ')} |`);
  }
  return lines.join('\n');
}
