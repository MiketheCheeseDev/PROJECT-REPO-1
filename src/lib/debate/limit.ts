export const MAX_CHARS = 280;

/** Shortens text to the limit: at the last full sentence, else at a word with "…". */
export function fitToLimit(text: string, max = MAX_CHARS): string {
  const t = text.trim();
  if (t.length <= max) return t;
  const head = t.slice(0, max);
  let end = -1;
  for (const m of head.matchAll(/[.!?](?=\s|$)/g)) end = m.index;
  if (end > 0) return head.slice(0, end + 1).trim();
  const room = t.slice(0, max - 1);
  const space = room.lastIndexOf(' ');
  return (space > 0 ? room.slice(0, space) : room).trimEnd() + '…';
}
