/** The same question typed differently compares equal: trimmed, single spaces, lower case. */
export function normalizeQuestion(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}
