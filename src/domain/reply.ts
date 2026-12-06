/** URL that runs a Shortcut with the reply text as its input. */
export function replyShortcutUrl(shortcutName: string, text: string): string {
  return `shortcuts://run-shortcut?name=${encodeURIComponent(shortcutName)}&input=text&text=${encodeURIComponent(text)}`;
}

/** The watch sends the index of the reply it showed; returns the text, or null when it is out of range. */
export function replyForId(replies: string[], id: string): string | null {
  const index = Number(id);
  return Number.isInteger(index) && index >= 0 && index < replies.length ? replies[index] : null;
}
