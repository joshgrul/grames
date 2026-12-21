import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { getMultiplayerBoard, type MultiplayerGame, type PlayerSeat } from "~/lib/multiplayer-games";
import {
  createMultiplayerLink,
  parseMultiplayerLink,
  readContacts,
  sanitizePlayerName,
  writeContacts,
  type Friend,
  type MultiplayerLink,
  type PlayerProfile,
} from "~/lib/multiplayer-links";
import {
  channelLabel,
  connectionTimeoutMs,
  createMultiplayerPeer,
  gatherDescription,
  parseRoomMessage,
  roomLifetimeMs,
} from "~/lib/multiplayer-peer";
import { buildPageMeta } from "~/lib/seo";
import { MultiplayerView, type InviteField, type MatchView } from "./multiplayer-view";

export function meta() {
  return buildPageMeta({
    title: "Play with Friends | GRames",
    description: "Play Beacon Lines and Circuit Chase with a friend online or on the same device.",
    path: "/multiplayer",
  });
}

type Room = {
  id: string;
  expires: number;
  game: MultiplayerGame;
  seat: PlayerSeat;
  targetId?: string;
  peer: RTCPeerConnection;
  controller: AbortController;
  channel?: RTCDataChannel;
  timeout?: ReturnType<typeof setTimeout>;
  round: number;
};
type RoomLink = Exclude<MultiplayerLink, { kind: "friend" }>;

function stopRoom(room: Room | null) {
  if (!room) return;
  clearTimeout(room.timeout);
  room.controller.abort();
  room.channel?.close();
  room.peer.close();
}

function getStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function initialMatch(game: MultiplayerGame, mode: MatchView["mode"], seat: PlayerSeat): MatchView {
  return { game, moves: [], mode, seat, opponent: "", waiting: mode === "online", connected: false };
}

export default function MultiplayerRoute() {
  const location = useLocation();
  const navigate = useNavigate();
  const [incomingLink, setIncomingLink] = useState<string>();
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [name, setName] = useState("");
  const [friends, setFriends] = useState<Friend[]>([]);
  const [match, setMatch] = useState<MatchView | null>(null);
  const [invite, setInvite] = useState<InviteField | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const activeRoom = useRef<Room | null>(null);
  const activeMatch = useRef<MatchView | null>(null);

  useEffect(() => {
    setIncomingLink(location.hash.startsWith("#play=")
      ? `${window.location.origin}/multiplayer${location.hash}`
      : undefined);
  }, [location.hash]);

  useEffect(() => {
    const storage = getStorage();
    const saved = storage && readContacts(storage, window.location.origin);
    const player = saved ? saved.profile : { id: crypto.randomUUID(), name: "Player" };
    setProfile(player);
    setName(saved ? player.name : "");
    if (saved) setFriends(saved.friends);
    return () => {
      const room = activeRoom.current;
      activeRoom.current = null;
      stopRoom(room);
    };
  }, []);

  useEffect(() => {
    if (!profile) return;
    const storage = getStorage();
    if (storage) writeContacts(storage, { profile: { ...profile, name: name.trim() || "Player" }, friends });
  }, [profile, name, friends]);

  function player(): PlayerProfile | null {
    return profile && { ...profile, name: name.trim() || "Player" };
  }

  function clearOpeningLink() {
    if (location.hash.startsWith("#play=")) {
      void navigate(location.pathname + location.search, { replace: true, preventScrollReset: true });
    }
  }

  function updateMatch(value: MatchView | null) {
    activeMatch.current = value;
    setMatch(value);
  }

  function leaveMatch(notice = "", notifyPeer = false) {
    const room = activeRoom.current;
    if (notifyPeer && room?.channel?.readyState === "open") {
      try {
        room.channel.send(JSON.stringify({ kind: "leave", round: room.round }));
      } catch {
        // A peer that already left does not require another notification.
      }
    }
    activeRoom.current = null;
    stopRoom(room);
    updateMatch(null);
    setInvite(null);
    setMessage(notice);
    setBusy(false);
  }

  function startConnectionTimer(room: Room) {
    clearTimeout(room.timeout);
    room.timeout = setTimeout(() => {
      if (activeRoom.current === room) {
        leaveMatch("A direct connection could not be made. Try another network or play on the same device.");
      }
    }, connectionTimeoutMs);
  }

  function attachChannel(room: Room, channel: RTCDataChannel) {
    if (channel.label !== channelLabel || room.channel) {
      channel.close();
      return;
    }
    room.channel = channel;
    function opened() {
      const current = activeMatch.current;
      if (activeRoom.current !== room || !current || current.connected) return;
      clearTimeout(room.timeout);
      updateMatch({ ...current, waiting: false, connected: true });
      setInvite((field) => field?.kind === "friend" ? field : null);
      setBusy(false);
      setMessage("");
    }
    channel.addEventListener("open", opened);
    if (channel.readyState === "open") opened();
    channel.addEventListener("close", () => {
      if (activeRoom.current === room) leaveMatch("Your friend left the match. Create a new invite to play again.");
    });
    channel.addEventListener("message", (event) => {
      const current = activeMatch.current;
      if (activeRoom.current !== room || !current?.connected) return;
      const data = parseRoomMessage(event.data);
      if (!data || data.round !== room.round) return;
      if (data.kind === "leave") {
        leaveMatch("Your friend left the match.");
        return;
      }
      const board = getMultiplayerBoard(current.game, current.moves);
      if (data.kind === "rematch") {
        if (board.outcome === null) return;
        room.round++;
        updateMatch({ ...current, moves: [] });
        return;
      }
      if (
        data.kind === "move" &&
        data.turn === current.moves.length &&
        board.nextPlayer !== room.seat &&
        board.legalMoves.includes(data.index)
      ) updateMatch({ ...current, moves: [...current.moves, data.index] });
    });
  }

  function startRoom(link: Pick<RoomLink, "room" | "expires" | "game">, seat: PlayerSeat, targetId?: string) {
    const room = {
      id: link.room,
      game: link.game,
      expires: link.expires,
      seat,
      targetId,
      peer: createMultiplayerPeer(),
      controller: new AbortController(),
      round: 0,
    };
    activeRoom.current = room;
    room.peer.addEventListener("connectionstatechange", () => {
      if (activeRoom.current === room && room.peer.connectionState === "failed") {
        leaveMatch("The direct connection closed. Try a new invite or a different network.");
      }
    });
    return room as Room;
  }

  async function host(game: MultiplayerGame, friend?: Friend) {
    const user = player();
    if (!user || busy) return;
    leaveMatch("", true);
    setBusy(true);
    const link = { room: crypto.randomUUID(), game, expires: Date.now() + roomLifetimeMs };
    let room: Room | undefined;
    try {
      room = startRoom(link, 0, friend?.id);
      updateMatch({ ...initialMatch(game, "online", 0), opponent: friend?.name ?? "" });
      attachChannel(room, room.peer.createDataChannel(channelLabel));
      const sdp = await gatherDescription(room.peer, await room.peer.createOffer(), room.controller.signal);
      if (activeRoom.current !== room) return;
      setInvite({
        kind: "match",
        label: "Match invite link",
        value: createMultiplayerLink(window.location.origin, { ...link, kind: "offer", profile: user, sdp }),
      });
      const expiringRoom = room;
      room.timeout = setTimeout(() => {
        if (activeRoom.current === expiringRoom) leaveMatch("That invite expired. Create a new one to play.");
      }, roomLifetimeMs);
      setBusy(false);
    } catch {
      if (!room || activeRoom.current === room) leaveMatch("Could not create a direct match in this browser.");
    }
  }

  async function acceptOffer(link: RoomLink, user: PlayerProfile) {
    if (activeMatch.current) {
      setMessage("Leave your current match before joining a new invite.");
      return;
    }
    clearOpeningLink();
    setInvite(null);
    setBusy(true);
    let room: Room | undefined;
    try {
      const guest = startRoom(link, 1, link.profile.id);
      room = guest;
      updateMatch({ ...initialMatch(link.game, "online", 1), opponent: link.profile.name });
      guest.peer.addEventListener("datachannel", (event) => {
        if (activeRoom.current === guest) attachChannel(guest, event.channel);
      });
      await guest.peer.setRemoteDescription({ type: "offer", sdp: link.sdp });
      const sdp = await gatherDescription(guest.peer, await guest.peer.createAnswer(), guest.controller.signal);
      if (activeRoom.current !== guest) return;
      setInvite({
        kind: "reply",
        label: "Match reply link",
        value: createMultiplayerLink(window.location.origin, {
          ...link,
          kind: "answer",
          profile: user,
          sdp,
        }),
      });
      setMessage("");
      setBusy(false);
      guest.timeout = setTimeout(() => {
        if (activeRoom.current === guest) leaveMatch("The invite expired before your friend connected.");
      }, Math.max(0, guest.expires - Date.now()));
    } catch {
      if (!room || activeRoom.current === room) leaveMatch("Could not join this match. Ask for a new invite.");
    }
  }

  async function acceptAnswer(link: RoomLink) {
    const room = activeRoom.current;
    const current = activeMatch.current;
    if (
      !room || !current || room.seat !== 0 || room.id !== link.room || room.game !== link.game ||
      room.expires !== link.expires || room.peer.signalingState !== "have-local-offer"
    ) {
      setMessage("Open this reply in the same tab that created the invite, or paste it there.");
      return;
    }
    if (room.targetId && room.targetId !== link.profile.id) {
      setMessage("This reply comes from a different friend card. Send a new invite to play with this person.");
      return;
    }
    setMessage("");
    setBusy(true);
    updateMatch({ ...current, opponent: link.profile.name });
    try {
      await room.peer.setRemoteDescription({ type: "answer", sdp: link.sdp });
      if (activeRoom.current !== room) return;
      clearOpeningLink();
      if (activeMatch.current?.connected) return;
      setInvite(null);
      startConnectionTimer(room);
      setBusy(false);
    } catch {
      if (activeRoom.current === room) {
        setBusy(false);
        setMessage("Could not use this reply. Ask your friend to copy the whole link.");
      }
    }
  }

  function importLink(value: string) {
    if (busy) return;
    const user = player();
    if (!user) return;
    const origin = window.location.origin;
    const link = parseMultiplayerLink(value.startsWith("#play=") ? `${origin}/multiplayer${value}` : value, origin);
    if (!link) {
      setMessage("That GRames link is invalid or expired. Copy the whole link and try again.");
      return;
    }
    if (link.profile.id === user.id) {
      setMessage("This is your own link. Ask your friend for theirs.");
      return;
    }
    if (link.kind === "offer") {
      void acceptOffer(link, user);
    } else if (link.kind === "answer") {
      void acceptAnswer(link);
    } else if (friends.length >= 100 && !friends.some((friend) => friend.id === link.profile.id)) {
      setMessage("Your friends list is full. Remove a friend first.");
    } else {
      const code = createMultiplayerLink(origin, link);
      setFriends((saved) => [...saved.filter((friend) => friend.id !== link.profile.id), { ...link.profile, code }]);
      clearOpeningLink();
      setMessage(`${link.profile.name} added to friends.`);
    }
  }

  function addMove(index: number) {
    const current = activeMatch.current;
    if (!current) return;
    const board = getMultiplayerBoard(current.game, current.moves);
    if (!board.legalMoves.includes(index)) return;
    const room = activeRoom.current;
    if (current.mode === "online") {
      if (
        !current.connected || !room || room.channel?.readyState !== "open" ||
        board.nextPlayer !== current.seat
      ) return;
      try {
        room.channel.send(JSON.stringify({ kind: "move", round: room.round, turn: current.moves.length, index }));
      } catch {
        leaveMatch("Your turn could not be sent. Create a new invite to play again.");
        return;
      }
    }
    updateMatch({ ...current, moves: [...current.moves, index] });
  }

  function rematch() {
    const current = activeMatch.current;
    if (!current) return;
    const room = activeRoom.current;
    if (current.mode === "online") {
      if (!current.connected || !room || room.channel?.readyState !== "open") return;
      if (getMultiplayerBoard(current.game, current.moves).outcome === null) return;
      try {
        room.channel.send(JSON.stringify({ kind: "rematch", round: room.round }));
      } catch {
        leaveMatch("The rematch could not start. Create a new invite to play again.");
        return;
      }
      room.round++;
    }
    updateMatch({ ...current, moves: [] });
  }

  async function copy(field: InviteField) {
    try {
      await navigator.clipboard.writeText(field.value);
      setMessage("Link copied. Share it privately with your friend.");
    } catch {
      setMessage("Select and copy the link from the box.");
    }
  }

  return (
    <MultiplayerView
      name={name}
      onName={(value) => setName(sanitizePlayerName(value))}
      friends={friends}
      onRemoveFriend={(id) => setFriends((saved) => saved.filter((friend) => friend.id !== id))}
      onFriendCode={() => {
        const user = player();
        if (!user) return;
        setInvite({
          kind: "friend",
          label: "Your friend card link",
          value: createMultiplayerLink(window.location.origin, { kind: "friend", profile: user }),
        });
        setMessage("");
      }}
      onLocal={(game) => {
        leaveMatch("", true);
        updateMatch(initialMatch(game, "local", 0));
      }}
      onHost={host}
      onImport={importLink}
      onCopy={copy}
      onMove={addMove}
      onRematch={rematch}
      onExit={() => leaveMatch("", true)}
      match={match}
      invite={invite}
      message={message}
      busy={busy}
      incomingLink={incomingLink}
    />
  );
}
