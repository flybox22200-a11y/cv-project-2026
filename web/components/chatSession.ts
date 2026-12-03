// Per-business chat session id kept in the visitor's browser so the form can link to the chat.
const key = (slug: string) => `chat-session:${slug}`;

export function getChatSession(slug: string): string | null {
  try {
    return localStorage.getItem(key(slug));
  } catch {
    return null;
  }
}

export function setChatSession(slug: string, id: string) {
  try {
    localStorage.setItem(key(slug), id);
  } catch {
    /* private mode */
  }
}
