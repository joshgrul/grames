import { isMultiplayerGame, type MultiplayerGame } from "./multiplayer-games";

export type PlayerProfile = { id: string; name: string };
export type Friend = PlayerProfile & { code: string };
type FriendCard = { kind: "friend"; profile: PlayerProfile };
type RoomLink = {
  kind: "offer" | "answer";
  profile: PlayerProfile;
  room: string;
  game: MultiplayerGame;
  expires: number;
  sdp: string;
};

export type MultiplayerLink = FriendCard | RoomLink;
const linkPattern = /^[\w-]+$/;
const idPattern = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;
const trustedOrigins = new Set([
  "https://grames.online",
  "https://www.grames.online",
  "https://grames.jogr.tech",
  "https://grames.vercel.app",
]);
const storageKey = "grames-multiplayer-v1";

export function sanitizePlayerName(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").slice(0, 24);
}

export function isProfile(value: unknown): value is PlayerProfile {
  if (!value || typeof value !== "object") return false;
  const { id, name } = value as Partial<PlayerProfile>;
  return (
    typeof id === "string" &&
    idPattern.test(id) &&
    typeof name === "string" &&
    name.length > 0 &&
    name.trim() === name &&
    name === sanitizePlayerName(name)
  );
}

export function createMultiplayerLink(origin: string, link: MultiplayerLink): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ ...link, v: 1 }));
  const token = btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
  return `${origin}/multiplayer#play=${token}`;
}

export function parseMultiplayerLink(
  value: string,
  origin: string,
  now = Date.now()
): MultiplayerLink | null {
  if (value.length > 24_000) return null;
  try {
    const url = new URL(value.trim());
    if (
      (url.origin !== origin && !trustedOrigins.has(url.origin)) ||
      url.username ||
      url.password ||
      url.pathname.replace(/\/$/, "") !== "/multiplayer" ||
      !url.hash.startsWith("#play=")
    ) return null;

    const token = url.hash.slice(6);
    if (!linkPattern.test(token)) return null;
    const base64 = token.replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const link = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (link?.v !== 1 || !isProfile(link.profile)) return null;

    const profile = { id: link.profile.id, name: link.profile.name };
    if (link.kind === "friend") return { kind: "friend", profile };
    if (
      (link.kind !== "offer" && link.kind !== "answer") ||
      typeof link.room !== "string" ||
      !idPattern.test(link.room) ||
      !isMultiplayerGame(link.game) ||
      !Number.isSafeInteger(link.expires) ||
      link.expires <= now ||
      link.expires > now + 45 * 60_000 ||
      typeof link.sdp !== "string" ||
      link.sdp.length > 12_000 ||
      !isDataChannelDescription(link.sdp)
    ) return null;

    return {
      kind: link.kind,
      profile,
      room: link.room,
      game: link.game,
      expires: link.expires,
      sdp: link.sdp,
    };
  } catch {
    return null;
  }
}

function isDataChannelDescription(sdp: string): boolean {
  const lines = sdp.split(/\r?\n/);
  const media = lines.filter((line) => line.startsWith("m="));
  return (
    lines[0] === "v=0" &&
    media.length === 1 &&
    /^m=application \d+ (?:UDP\/DTLS\/SCTP|DTLS\/SCTP) (?:webrtc-datachannel|\d+)$/.test(media[0]) &&
    lines.some((line) => line.startsWith("a=candidate:"))
  );
}

type Contacts = { profile: PlayerProfile; friends: Friend[] };

export function readContacts(storage: Pick<Storage, "getItem">, origin: string): Contacts | null {
  try {
    const data = JSON.parse(storage.getItem(storageKey) ?? "null");
    if (!isProfile(data?.profile)) return null;
    const friends = new Map<string, Friend>();
    if (Array.isArray(data.friends)) {
      for (const friend of data.friends.slice(0, 100)) {
        if (typeof friend?.code !== "string") continue;
        const card = parseMultiplayerLink(friend.code, origin);
        if (card?.kind === "friend" && card.profile.id !== data.profile.id) {
          friends.set(card.profile.id, { ...card.profile, code: friend.code });
        }
      }
    }
    return { profile: data.profile, friends: Array.from(friends.values()) };
  } catch {
    return null;
  }
}

export function writeContacts(storage: Pick<Storage, "setItem">, contacts: Contacts): boolean {
  try {
    storage.setItem(storageKey, JSON.stringify(contacts));
    return true;
  } catch {
    return false;
  }
}
