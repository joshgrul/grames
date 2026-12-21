import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link } from "react-router";
import {
  ArrowLeft,
  Copy,
  Gamepad2,
  Link2,
  RotateCcw,
  UserRoundPlus,
  Users,
  X,
} from "lucide-react";
import {
  getMultiplayerBoard,
  multiplayerGames,
  type MultiplayerGame,
  type PlayerSeat,
} from "~/lib/multiplayer-games";
import type { Friend } from "~/lib/multiplayer-links";
import "./multiplayer.css";

export type { Friend } from "~/lib/multiplayer-links";
export type InviteField = { label: string; value: string; kind: "match" | "reply" | "friend" };
export type MatchView = {
  game: MultiplayerGame;
  moves: readonly number[];
  mode: "local" | "online";
  seat: PlayerSeat;
  opponent: string;
  waiting: boolean;
  connected: boolean;
};

export type MultiplayerViewProps = {
  name: string;
  onName: (name: string) => void;
  friends: Friend[];
  onRemoveFriend: (id: string) => void;
  onFriendCode: () => void;
  onLocal: (game: MultiplayerGame) => void;
  onHost: (game: MultiplayerGame, friend?: Friend) => void;
  onImport: (value: string) => void;
  onCopy: (field: InviteField) => void;
  onMove: (index: number) => void;
  onRematch: () => void;
  onExit: () => void;
  match: MatchView | null;
  invite: InviteField | null;
  incomingLink?: string;
  message: string;
  busy: boolean;
};

const BOARD_WIDTH = 5;
const ARROW_MOVES: Partial<Record<string, [number, number]>> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

const inviteInstructions = {
  match: "Send this link privately to your friend. Keep this tab open, then paste their reply below and select Open link.",
  reply: "Send this reply privately to your friend and keep this tab open. They’ll need to paste it into the tab where they started the match and select Open link.",
  friend: "Share this link so a friend can add you to their GRames friends list.",
};

const previewCells: Record<MultiplayerGame, (PlayerSeat | "start" | null)[]> = {
  "beacon-lines": [
    null, null, 1, null, null,
    null, 0, null, 1, null,
    null, null, 0, null, null,
    null, 1, null, 0, null,
    null, null, null, null, null,
  ],
  "circuit-chase": [
    null, null, null, null, null,
    null, null, 0, 1, null,
    null, null, "start", 0, 1,
    null, null, null, null, 0,
    null, null, null, null, null,
  ],
};

function cellSymbol(cell: PlayerSeat | "start" | null) {
  if (cell === 0) return "●";
  if (cell === 1) return "◆";
  return cell === "start" ? "✦" : "";
}

function InviteLink({ field, onCopy }: { field: InviteField; onCopy: MultiplayerViewProps["onCopy"] }) {
  return (
    <div className="multi-invite">
      <label htmlFor="multi-invite-link">{field.label}</label>
      <p id="multi-invite-help">{inviteInstructions[field.kind]}</p>
      <div className="multi-field-row">
        <input
          id="multi-invite-link"
          aria-describedby="multi-invite-help"
          value={field.value}
          readOnly
          onFocus={(event) => event.currentTarget.select()}
        />
        <button type="button" className="multi-button multi-primary" onClick={() => onCopy(field)}>
          <Copy aria-hidden="true" /> Copy link
        </button>
      </div>
    </div>
  );
}

function LinkIntake({ busy, incomingLink, onImport }: Pick<MultiplayerViewProps, "busy" | "incomingLink" | "onImport">) {
  const [value, setValue] = useState(incomingLink ?? "");

  useEffect(() => {
    if (incomingLink) setValue(incomingLink);
  }, [incomingLink]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const link = value.trim();
    if (link && !busy) onImport(link);
  }

  return (
    <form className="multi-join" onSubmit={submit}>
      <label htmlFor="multi-paste-link">Have a GRames link?</label>
      <div className="multi-field-row">
        <input
          id="multi-paste-link"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Paste a game, reply or friend link"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          inputMode="url"
        />
        <button className="multi-button" type="submit" disabled={busy || !value.trim()}>
          <Link2 aria-hidden="true" /> Open link
        </button>
      </div>
    </form>
  );
}

function LobbyJoin({ name, onName, busy, incomingLink, onImport }: Pick<
  MultiplayerViewProps, "name" | "onName" | "busy" | "incomingLink" | "onImport"
>) {
  return (
    <section className="multi-panel multi-profile" aria-labelledby="multi-profile-title">
      <h2 id="multi-profile-title">{incomingLink ? "Open your GRames link" : "Join a friend"}</h2>
      <div className="multi-name-field">
        <label htmlFor="multi-name">Display name</label>
        <input
          id="multi-name"
          placeholder="Choose a nickname"
          value={name}
          maxLength={24}
          autoComplete="nickname"
          onChange={(event) => onName(event.target.value)}
        />
      </div>
      <LinkIntake busy={busy} incomingLink={incomingLink} onImport={onImport} />
    </section>
  );
}

function FriendsPanel({ friends, busy, invite, onCopy, onFriendCode, onRemoveFriend, onHost }: Pick<
  MultiplayerViewProps, "friends" | "busy" | "invite" | "onCopy" | "onFriendCode" | "onRemoveFriend" | "onHost"
>) {
  return (
    <section className="multi-panel multi-friends" aria-labelledby="multi-friends-title">
      <div className="multi-panel-heading">
        <Users aria-hidden="true" />
        <h2 id="multi-friends-title">Friends</h2>
      </div>
      <p>Saved in this browser. Open a friend’s link to add them.</p>
      <button className="multi-button" type="button" onClick={onFriendCode} disabled={busy}>
        <UserRoundPlus aria-hidden="true" /> Get my friend link
      </button>
      {invite?.kind === "friend" && <InviteLink field={invite} onCopy={onCopy} />}
      {friends.length > 0 && (
        <ul className="multi-friend-list">
          {friends.map((friend) => (
            <li className="multi-friend" key={friend.id}>
              <div className="multi-friend-main">
                <span className="multi-avatar" aria-hidden="true">{Array.from(friend.name)[0]?.toUpperCase()}</span>
                <b>{friend.name}</b>
                <button
                  className="multi-icon-button multi-remove-friend"
                  type="button"
                  aria-label={`Remove ${friend.name}`}
                  onClick={() => onRemoveFriend(friend.id)}
                >
                  <X aria-hidden="true" />
                </button>
              </div>
              <details>
                <summary>Invite to play<span className="sr-only"> with {friend.name}</span></summary>
                <div className="multi-actions">
                  {multiplayerGames.map((game) => (
                    <button
                      className="multi-button"
                      key={game.id}
                      type="button"
                      onClick={() => onHost(game.id, friend)}
                      disabled={busy}
                    >
                      {game.title}
                    </button>
                  ))}
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function MatchBoard({ match, name, onMove, onRematch }: Pick<
  MultiplayerViewProps, "name" | "onMove" | "onRematch"
> & { match: MatchView }) {
  const board = getMultiplayerBoard(match.game, match.moves);
  const [focusIndex, setFocusIndex] = useState(board.legalMoves[0] ?? 0);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const local = match.mode === "local";
  const ready = local || match.connected;
  const canMove = ready && board.outcome === null && (local || board.nextPlayer === match.seat);
  const opponentSeat = match.seat === 0 ? 1 : 0;
  const playerNames = ["Player 1", "Player 2"];
  if (!local) {
    playerNames[match.seat] = name.trim() || "You";
    playerNames[opponentSeat] = match.opponent || "Friend";
  }

  let status: string;
  if (!ready) {
    status = match.waiting ? "Waiting for your friend to join." : "Connection closed.";
  } else if (board.outcome === "draw") {
    status = "It’s a draw!";
  } else if (board.outcome !== null) {
    status = !local && board.outcome === match.seat ? "You win!" : `${playerNames[board.outcome]} wins!`;
  } else {
    status = !local && canMove ? "Your turn" : `${playerNames[board.nextPlayer]}’s turn`;
  }

  function handleBoardKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const direction = ARROW_MOVES[event.key];
    if (!direction || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const row = Math.floor(index / BOARD_WIDTH) + direction[0];
    const column = index % BOARD_WIDTH + direction[1];
    if (row < 0 || row >= BOARD_WIDTH || column < 0 || column >= BOARD_WIDTH) return;
    const next = row * BOARD_WIDTH + column;
    setFocusIndex(next);
    cells.current[next]?.focus();
  }

  return (
    <section className="multi-panel multi-game-panel" aria-label="Match">
      <div className="multi-match-status">
        <p role="status" aria-atomic="true">{status}</p>
        {ready && (local || board.outcome !== null) && (
          <button className="multi-button" type="button" onClick={onRematch}>
            <RotateCcw aria-hidden="true" /> {board.outcome === null ? "Restart" : "Play again"}
          </button>
        )}
      </div>
      <div className="multi-players">
        {playerNames.map((playerName, index) => (
          <div className="multi-player" data-player={index} key={index}>
            <span className="multi-player-mark" aria-hidden="true">{cellSymbol(index as PlayerSeat)}</span>
            <span className="multi-player-name">{playerName}</span>
            {match.game === "beacon-lines" && (
              <span className="multi-player-score" aria-label={`${board.scores[index]} lines`}>
                {board.scores[index]}
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="multi-board" role="group" aria-label="Game board" aria-describedby="multi-board-help">
        {board.cells.map((cell, index) => {
          const row = Math.floor(index / BOARD_WIDTH) + 1;
          const column = index % BOARD_WIDTH + 1;
          const legal = canMove && board.legalMoves.includes(index);
          const contents = cell === null ? "empty" : cell === "start" ? "start" : playerNames[cell];
          return (
            <button
              className="multi-cell"
              key={index}
              type="button"
              ref={(node) => { cells.current[index] = node; }}
              tabIndex={index === focusIndex ? 0 : -1}
              aria-label={`Row ${row}, column ${column}, ${contents}${legal ? ", available" : ""}`}
              aria-disabled={!legal}
              data-cell={cell ?? "empty"}
              data-last={index === board.lastMove || undefined}
              onKeyDown={(event) => handleBoardKey(event, index)}
              onFocus={() => setFocusIndex(index)}
              onClick={() => { if (legal) onMove(index); }}
            >
              <span aria-hidden="true">{cellSymbol(cell)}</span>
            </button>
          );
        })}
      </div>
      <p className="multi-board-help" id="multi-board-help">Tap a square, or use the arrow keys and Enter.</p>
    </section>
  );
}

export function MultiplayerView(props: MultiplayerViewProps) {
  const { name, onLocal, onHost, onExit, match, invite, incomingLink, message, busy } = props;
  const game = multiplayerGames.find((candidate) => candidate.id === match?.game);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const inMatch = match !== null;
  const wasInMatch = useRef(inMatch);

  useEffect(() => {
    if (wasInMatch.current !== inMatch) titleRef.current?.focus();
    wasInMatch.current = inMatch;
  }, [inMatch]);

  return (
    <div className="multi-page">
      <header className="multi-hero">
        <div>
          {match ? (
            <button className="multi-back" type="button" onClick={onExit}>
              <ArrowLeft aria-hidden="true" /> Leave match
            </button>
          ) : (
            <Link className="multi-back" to="/"><ArrowLeft aria-hidden="true" /> Arcade</Link>
          )}
          <h1 ref={titleRef} tabIndex={-1}>{game?.title ?? "Multiplayer"}</h1>
          <p>{game?.description ?? "Two players, one board. Challenge a friend online or take turns on the same device."}</p>
        </div>
        <div className="multi-hero-icon" aria-hidden="true"><Users /></div>
      </header>

      <p className="multi-feedback" role="status" aria-atomic="true">{message}</p>
      {!inMatch && incomingLink && <LobbyJoin {...props} />}

      {match && game ? (
        <div className="multi-match-layout">
          <aside className="multi-panel multi-match-info" aria-label="Match information">
            <h2>{match.mode === "local" ? "Same device" : "Online match"}</h2>
            {match.mode === "online" && busy && !match.connected && (
              <p role="status">{invite ? "Connecting to your friend…" : "Preparing a private link…"}</p>
            )}
            {invite && <InviteLink field={invite} onCopy={props.onCopy} />}
            {match.mode === "online" && match.seat === 0 && !match.connected && (
              <LinkIntake busy={busy} incomingLink={incomingLink} onImport={props.onImport} />
            )}
            <h3>How to play</h3>
            <p>{game.rules}</p>
          </aside>
          <MatchBoard match={match} name={name} onMove={props.onMove} onRematch={props.onRematch} />
        </div>
      ) : (
        <div className="multi-lobby-layout">
          <section className="multi-library" aria-labelledby="multi-library-title">
            <h2 id="multi-library-title">Choose a game</h2>
            <div className="multi-games">
              {multiplayerGames.map((option) => (
                <article className="multi-panel multi-game-card" data-game={option.id} key={option.id}>
                  <div className="multi-game-art" aria-hidden="true">
                    <div className="multi-preview">
                      {previewCells[option.id].map((cell, index) => (
                        <span key={index} data-cell={cell ?? "empty"}>{cellSymbol(cell)}</span>
                      ))}
                    </div>
                  </div>
                  <div className="multi-game-copy">
                    <h3>{option.title}</h3>
                    <p>{option.description}</p>
                    <div className="multi-actions">
                      <button className="multi-button multi-primary" type="button" disabled={busy} onClick={() => onHost(option.id)}>
                        <Link2 aria-hidden="true" /> Invite a friend<span className="sr-only"> to {option.title}</span>
                      </button>
                      <button className="multi-button" type="button" disabled={busy} onClick={() => onLocal(option.id)}>
                        <Gamepad2 aria-hidden="true" /> Same device<span className="sr-only"> for {option.title}</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <div className="multi-lobby-side">
            {!incomingLink && <LobbyJoin {...props} />}
            <FriendsPanel {...props} />
          </div>
        </div>
      )}
    </div>
  );
}
