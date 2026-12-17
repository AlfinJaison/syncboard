/** Identity and presence state each client shares through Yjs awareness. */

export interface PresenceUser {
  name: string;
  color: string;
}

export interface PresenceState {
  user: PresenceUser;
  /** Pointer position in board-surface pixels, or null when the pointer left the board. */
  cursor: { x: number; y: number } | null;
  /** Id of the task this person is dragging right now. */
  dragging: string | null;
}

export interface Peer extends PresenceState {
  clientId: number;
}

const ADJECTIVES = ["Swift", "Calm", "Bright", "Bold", "Quiet", "Clever", "Lucky", "Sunny"];
const ANIMALS = ["Otter", "Falcon", "Panda", "Lynx", "Heron", "Koala", "Fox", "Orca"];
const COLORS = ["#6366f1", "#ec4899", "#f59e0b", "#10b981", "#0ea5e9", "#ef4444", "#8b5cf6", "#14b8a6"];

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

const STORAGE_KEY = "syncboard:user";

/** A random friendly identity, kept per browser tab so a reload keeps the same name. */
export function getOrCreateUser(): PresenceUser {
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as PresenceUser;
      if (typeof parsed.name === "string" && typeof parsed.color === "string") return parsed;
    }
  } catch {
    // sessionStorage can be unavailable (privacy mode); fall through to a fresh identity.
  }
  const user = { name: `${pick(ADJECTIVES)} ${pick(ANIMALS)}`, color: pick(COLORS) };
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  } catch {
    // ignore
  }
  return user;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
