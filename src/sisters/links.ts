/** Links to the sibling sites, taken from whatever the game master pastes. */

/** The first link to a site in some text, however it's wrapped: alone, or as Discord takes one, [title](link). */
export function linkIn(text: string, site: string): string | null {
  for (const [found] of text.matchAll(/https:\/\/[^\s"'<>()[\]\\]+/g)) if (found.startsWith(site)) return found;
  return null;
}

/** Text cut to what a site takes, between words if it can be. */
export function cutTo(text: string, longest: number): string {
  const whole = text.trim();
  if (whole.length <= longest) return whole;
  const cut = whole.slice(0, longest - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > longest / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

type Fields = Record<string, unknown>;
export const fieldsOf = (data: unknown): Fields | null => (data && typeof data === 'object' && !Array.isArray(data) ? (data as Fields) : null);
