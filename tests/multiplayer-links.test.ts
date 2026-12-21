import { describe, expect, it } from "vitest";
import {
  createMultiplayerLink,
  parseMultiplayerLink,
  readContacts,
  writeContacts,
  type MultiplayerLink,
} from "../app/lib/multiplayer-links";
import { parseRoomMessage } from "../app/lib/multiplayer-peer";

const origin = "https://grames.online";
const now = Date.UTC(2026, 11, 21, 5);
const profile = { id: "ac2275f1-10ba-4af8-af72-31c1be18335b", name: "Zoë" };
const offer = {
  kind: "offer",
  room: "db0a0eb7-e598-4315-bd45-f0c4c6256102",
  game: "circuit-chase",
  expires: now + 10 * 60_000,
  profile,
  sdp: [
    "v=0",
    "m=application 9 UDP/DTLS/SCTP webrtc-datachannel",
    "a=candidate:0 1 UDP 0 192.0.2.1 9 typ host",
  ].join("\r\n"),
} satisfies MultiplayerLink;

describe("multiplayer links", () => {
  it("round-trips invite, reply and friend card links", () => {
    const links: MultiplayerLink[] = [offer, { ...offer, kind: "answer" }, { kind: "friend", profile }];
    for (const link of links) {
      const url = createMultiplayerLink(origin, link);
      expect(parseMultiplayerLink(url, origin, now)).toEqual(link);
      expect(new URL(url).search).toBe("");
    }
  });

  it("accepts GRames aliases and rejects other sites or unrelated paths", () => {
    const url = createMultiplayerLink(origin, offer);
    expect(parseMultiplayerLink(url.replace(origin, "https://grames.jogr.tech"), origin, now)).toEqual(offer);
    expect(parseMultiplayerLink(url.replace(origin, "https://example.org"), origin, now)).toBeNull();
    expect(parseMultiplayerLink(url.replace("/multiplayer", "/classics"), origin, now)).toBeNull();
  });

  it("rejects expired, malformed and non-game links", () => {
    expect(parseMultiplayerLink(createMultiplayerLink(origin, offer), origin, offer.expires)).toBeNull();
    expect(parseMultiplayerLink(`${origin}/multiplayer#play=broken_link`, origin, now)).toBeNull();
    const audioOffer = { ...offer, sdp: offer.sdp + "\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111" };
    expect(parseMultiplayerLink(createMultiplayerLink(origin, audioOffer), origin, now)).toBeNull();
  });

  it("restores saved friend cards without duplicates or self-entries", () => {
    const current = { id: offer.room, name: "Player" };
    const code = createMultiplayerLink(origin, { kind: "friend", profile });
    const friend = { ...profile, code };
    const self = { ...current, code: createMultiplayerLink(origin, { kind: "friend", profile: current }) };
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };
    expect(writeContacts(storage, { profile: current, friends: [friend, self, friend] })).toBe(true);
    expect(readContacts(storage, origin)).toEqual({ profile: current, friends: [friend] });
  });
});

describe("multiplayer peer messages", () => {
  it("accepts only bounded turns and recognized commands", () => {
    const move = { kind: "move", round: 0, turn: 1, index: 24 };
    expect(parseRoomMessage(JSON.stringify(move))).toEqual(move);
    expect(parseRoomMessage(JSON.stringify({ ...move, round: -1 }))).toBeNull();
    expect(parseRoomMessage(JSON.stringify({ ...move, turn: 1.5 }))).toBeNull();
    expect(parseRoomMessage(JSON.stringify({ ...move, index: 25 }))).toBeNull();
    expect(parseRoomMessage('{"kind":"restart","round":0}')).toBeNull();
    expect(parseRoomMessage('{"kind":"rematch","round":4}')).toEqual({ kind: "rematch", round: 4 });
  });
});
