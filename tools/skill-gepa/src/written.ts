/** A file the student left in its case folder, as text. */
export type WrittenFile = { relativePath: string; text: string };

export const MAX_FILE_CHARS = 50_000;
export const MAX_TOTAL_CHARS = 200_000;

const clip = (s: string, n: number): string => (s.length > n ? `${s.slice(0, n)}\n…[clipped]` : s);

/**
 * The output a case is scored on: the reply, then every file the student wrote.
 * A skill whose deliverable is a file ("write crco28-kyc-hit-assessment.json") replies "done"; scoring only
 * the reply would score every candidate zero and compare nothing.
 */
export function outputWithFiles(reply: string, files: readonly WrittenFile[]): string {
  const sorted = [...files].sort((a, b) => (a.relativePath < b.relativePath ? -1 : 1));
  const blocks = sorted.map((f) => `=== file: ${f.relativePath} ===\n${clip(f.text, MAX_FILE_CHARS)}`);
  const all = [reply.trim(), ...blocks].filter((b) => b !== '').join('\n\n');
  return clip(all, MAX_TOTAL_CHARS);
}
