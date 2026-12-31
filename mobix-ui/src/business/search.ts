/** Whether every word of a search appears somewhere in these texts. */
export function matches(search: string, ...texts: (string | null | undefined)[]) {
  const text = texts.join(" ").toLowerCase();
  return search.toLowerCase().split(/\s+/).filter(Boolean).every((word) => text.includes(word));
}
