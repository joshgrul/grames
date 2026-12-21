export const roomLifetimeMs = 30 * 60_000;
export const connectionTimeoutMs = 45_000;
export const channelLabel = "grames-board-v1";

export function createMultiplayerPeer(): RTCPeerConnection {
  return new RTCPeerConnection({
    iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
  });
}

export async function gatherDescription(
  peer: RTCPeerConnection,
  description: RTCSessionDescriptionInit,
  signal: AbortSignal
): Promise<string> {
  await peer.setLocalDescription(description);
  if (peer.iceGatheringState !== "complete") {
    await new Promise<void>((resolve, reject) => {
      const deadline = setTimeout(complete, 8_000);
      function cleanup() {
        clearTimeout(deadline);
        peer.removeEventListener("icegatheringstatechange", onStateChange);
        signal.removeEventListener("abort", onAbort);
      }
      function complete() {
        cleanup();
        resolve();
      }
      function onStateChange() {
        if (peer.iceGatheringState === "complete") complete();
      }
      function onAbort() {
        cleanup();
        reject(new DOMException("Room closed", "AbortError"));
      }
      peer.addEventListener("icegatheringstatechange", onStateChange);
      signal.addEventListener("abort", onAbort, { once: true });
      if (signal.aborted) onAbort();
      else onStateChange();
    });
  }
  signal.throwIfAborted();
  const sdp = peer.localDescription?.sdp;
  if (!sdp || !/^a=candidate:/m.test(sdp)) {
    throw new Error("No direct connection candidates");
  }
  return sdp;
}

type MoveMessage = { kind: "move"; round: number; turn: number; index: number };
type RoomMessage = MoveMessage | { kind: "rematch" | "leave"; round: number };

export function parseRoomMessage(data: unknown): RoomMessage | null {
  if (typeof data !== "string" || data.length > 180) return null;
  try {
    const value = JSON.parse(data);
    if (!Number.isSafeInteger(value?.round) || value.round < 0) return null;
    const { kind, round, turn, index } = value;
    if (kind === "rematch" || kind === "leave") return { kind, round };
    if (
      kind === "move" &&
      Number.isInteger(turn) &&
      turn >= 0 &&
      turn < 25 &&
      Number.isInteger(index) &&
      index >= 0 &&
      index < 25
    ) return { kind, round, turn, index };
    return null;
  } catch {
    return null;
  }
}
