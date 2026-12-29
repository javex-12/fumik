import type { Player } from '@fumik/shared/types';

export type TileState = 'solid' | 'cracked' | 'gone';
export type PowerType = 'shockwave' | 'swap' | null;

export interface HexTile {
  r: number;
  c: number;
  state: TileState;
  power: PowerType;
}

export interface HexCollapseState {
  status: 'playing' | 'gameover';
  rows: number;
  cols: number;
  tiles: HexTile[][];
  positions: Record<string, { r: number; c: number }>;
  aliveIds: string[];
  powers: Record<string, PowerType>;
  turnOrder: string[];
  turnIndex: number;
  lastLog: string;
  winnerUserId?: string;
}

export function getHexDims(count: number) {
  if (count <= 2) return { rows: 5, cols: 5 };
  if (count <= 4) return { rows: 6, cols: 6 };
  if (count <= 6) return { rows: 7, cols: 7 };
  return { rows: 8, cols: 8 };
}

export function initHexCollapseState(players: Player[]): HexCollapseState {
  const aliveIds = players.filter((p) => p.isConnected).slice(0, 10).map((p) => p.userId);
  const { rows, cols } = getHexDims(aliveIds.length);

  const tiles: HexTile[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (__, c) => ({
      r,
      c,
      state: 'solid',
      power: Math.random() < 0.14 ? (Math.random() < 0.5 ? 'shockwave' : 'swap') : null,
    }))
  );

  // Place players spread across corners & edges
  const spawns: { r: number; c: number }[] = [
    { r: 0, c: 0 },
    { r: rows - 1, c: cols - 1 },
    { r: 0, c: cols - 1 },
    { r: rows - 1, c: 0 },
    { r: 0, c: Math.floor(cols / 2) },
    { r: rows - 1, c: Math.floor(cols / 2) },
    { r: Math.floor(rows / 2), c: 0 },
    { r: Math.floor(rows / 2), c: cols - 1 },
    { r: 1, c: 1 },
    { r: rows - 2, c: cols - 2 },
  ];

  const positions: Record<string, { r: number; c: number }> = {};
  const powers: Record<string, PowerType> = {};
  aliveIds.forEach((uid, i) => {
    const pos = spawns[i % spawns.length];
    positions[uid] = { ...pos };
    tiles[pos.r][pos.c].power = null;
    powers[uid] = null;
  });

  return {
    status: 'playing',
    rows,
    cols,
    tiles,
    positions,
    aliveIds,
    powers,
    turnOrder: [...aliveIds],
    turnIndex: 0,
    lastLog: 'Arena live! Every tile breaks behind you.',
  };
}

function getAdjacentSolid(state: HexCollapseState, r: number, c: number) {
  const occupied = new Set(
    state.aliveIds.map((uid) => {
      const p = state.positions[uid];
      return `${p.r}-${p.c}`;
    })
  );
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]];
  const out: { r: number; c: number }[] = [];
  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (
      nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols &&
      state.tiles[nr][nc].state !== 'gone' &&
      !occupied.has(`${nr}-${nc}`)
    ) {
      out.push({ r: nr, c: nc });
    }
  }
  return out;
}

export function applyHexCollapseInput(
  state: HexCollapseState,
  players: Player[],
  userId: string,
  input: any
): { state: HexCollapseState; changed: boolean; gameOver?: boolean; winnerUserId?: string } {
  if (state.status !== 'playing') return { state, changed: false };
  const nameOf = (uid: string) => players.find((p) => p.userId === uid)?.name || 'Player';
  const activeUid = state.turnOrder[state.turnIndex];
  if (userId !== activeUid || !state.aliveIds.includes(userId)) return { state, changed: false };

  const tiles = state.tiles.map((row) => row.map((t) => ({ ...t })));
  const positions = { ...state.positions };
  const powers = { ...state.powers };
  let aliveIds = [...state.aliveIds];
  let log = state.lastLog;

  if (input?.action === 'use_power') {
    const p = powers[userId];
    if (!p) return { state, changed: false };
    powers[userId] = null;

    if (p === 'swap') {
      const rivals = aliveIds.filter((uid) => uid !== userId);
      if (rivals.length > 0) {
        const target = rivals[Math.floor(Math.random() * rivals.length)];
        const tmp = positions[userId];
        positions[userId] = positions[target];
        positions[target] = tmp;
        log = `${nameOf(userId)} SWAPPED places with ${nameOf(target)}!`;
      }
    } else if (p === 'shockwave') {
      const me = positions[userId];
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = me.r + dr;
        const nc = me.c + dc;
        if (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols) {
          const occupiedBy = aliveIds.find((uid) => uid !== userId && positions[uid].r === nr && positions[uid].c === nc);
          if (!occupiedBy) tiles[nr][nc].state = 'gone';
        }
      }
      log = `${nameOf(userId)} blasted a SHOCKWAVE — nearby tiles collapsed!`;
    }

    return { state: { ...state, tiles, positions, powers, lastLog: log }, changed: true };
  }

  if (input?.action === 'move') {
    const toR = Number(input.r);
    const toC = Number(input.c);
    const cur = positions[userId];
    const dr = Math.abs(toR - cur.r);
    const dc = Math.abs(toC - cur.c);
    if (dr > 1 || dc > 1 || (dr === 0 && dc === 0)) return { state, changed: false };
    if (toR < 0 || toR >= state.rows || toC < 0 || toC >= state.cols) return { state, changed: false };
    if (tiles[toR][toC].state === 'gone') return { state, changed: false };
    if (aliveIds.some((uid) => positions[uid].r === toR && positions[uid].c === toC)) return { state, changed: false };

    // Previous tile breaks immediately!
    tiles[cur.r][cur.c].state = 'gone';
    positions[userId] = { r: toR, c: toC };
    log = `${nameOf(userId)} leaped away!`;

    if (tiles[toR][toC].power) {
      powers[userId] = tiles[toR][toC].power;
      log = `${nameOf(userId)} grabbed ${tiles[toR][toC].power!.toUpperCase()}!`;
      tiles[toR][toC].power = null;
    }

    // Eliminate any trapped players with 0 moves
    const nextStateBase: HexCollapseState = { ...state, tiles, positions, powers, aliveIds };
    const trapped = aliveIds.filter((uid) => getAdjacentSolid(nextStateBase, positions[uid].r, positions[uid].c).length === 0);
    if (trapped.length > 0 && aliveIds.length - trapped.length >= 1) {
      aliveIds = aliveIds.filter((uid) => !trapped.includes(uid));
      log = `${trapped.map(nameOf).join(' & ')} got trapped and fell!`;
    }

    if (aliveIds.length <= 1) {
      const winnerUserId = aliveIds[0] || userId;
      return {
        state: {
          ...state,
          tiles,
          positions,
          powers,
          aliveIds,
          status: 'gameover',
          winnerUserId,
          lastLog: log,
        },
        changed: true,
        gameOver: true,
        winnerUserId,
      };
    }

    // Advance to next alive player
    let nextIdx = (state.turnIndex + 1) % state.turnOrder.length;
    for (let i = 0; i < state.turnOrder.length; i++) {
      if (aliveIds.includes(state.turnOrder[nextIdx])) break;
      nextIdx = (nextIdx + 1) % state.turnOrder.length;
    }

    return {
      state: {
        ...state,
        tiles,
        positions,
        powers,
        aliveIds,
        turnIndex: nextIdx,
        lastLog: log,
      },
      changed: true,
    };
  }

  return { state, changed: false };
}
