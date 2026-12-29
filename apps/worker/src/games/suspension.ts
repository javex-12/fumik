import type { Player } from '@fumik/shared/types';

export interface ReactorNode {
  id: number;
  label: string;
  fixed: boolean;
}

export interface SuspensionState {
  status: 'playing' | 'voting' | 'gameover';
  aliveIds: string[];
  saboteurIds: string[]; // stripped per viewer!
  nodes: ReactorNode[];
  meltdownAt: number;
  votes: Record<string, string>; // voter -> targetId or 'skip'
  winnerTeam?: 'crew' | 'saboteur';
  winnerUserId?: string;
  lastLog: string;
}

const NODE_LABELS = ['Core', 'Cooling', 'Shields', 'Relay', 'Oxygen', 'Thruster'];

export function initSuspensionState(players: Player[]): SuspensionState {
  const aliveIds = players.filter((p) => p.isConnected).slice(0, 10).map((p) => p.userId);
  const sabCount = aliveIds.length >= 6 ? 2 : 1;
  const saboteurIds = [...aliveIds].sort(() => Math.random() - 0.5).slice(0, sabCount);

  return {
    status: 'playing',
    aliveIds,
    saboteurIds,
    nodes: NODE_LABELS.map((label, id) => ({ id, label, fixed: false })),
    meltdownAt: Date.now() + 120_000, // 2-minute round
    votes: {},
    lastLog: `Fix all 6 nodes before meltdown. ${sabCount} secret Saboteur${sabCount > 1 ? 's' : ''} among you!`,
  };
}

export function sanitizeSuspensionForPlayer(state: SuspensionState, viewerUserId: string) {
  const isSab = state.saboteurIds.includes(viewerUserId);
  return {
    status: state.status,
    aliveIds: state.aliveIds,
    myRole: isSab ? 'saboteur' : 'crew',
    saboteurIds: state.status === 'gameover' || isSab ? state.saboteurIds : [],
    nodes: state.nodes,
    meltdownAt: state.meltdownAt,
    voteCount: Object.keys(state.votes).length,
    myVote: state.votes[viewerUserId] || null,
    winnerTeam: state.winnerTeam,
    winnerUserId: state.winnerUserId,
    lastLog: state.lastLog,
  };
}

export function applySuspensionInput(
  state: SuspensionState,
  players: Player[],
  userId: string,
  input: any
): { state: SuspensionState; changed: boolean; gameOver?: boolean; winnerUserId?: string } {
  if (state.status === 'gameover') return { state, changed: false };
  const nameOf = (uid: string) => players.find((p) => p.userId === uid)?.name || 'Player';
  const now = Date.now();

  if (input?.action === 'check_meltdown' && now >= state.meltdownAt) {
    const winnerUserId = state.saboteurIds[0];
    return {
      state: {
        ...state,
        status: 'gameover',
        winnerTeam: 'saboteur',
        winnerUserId,
        lastLog: 'MELTDOWN! Saboteurs win!',
      },
      changed: true,
      gameOver: true,
      winnerUserId,
    };
  }

  if (!state.aliveIds.includes(userId)) return { state, changed: false };

  if (input?.action === 'repair' && state.status === 'playing') {
    const nodeId = Number(input.nodeId);
    const nodes = state.nodes.map((n) => (n.id === nodeId ? { ...n, fixed: true } : n));
    if (nodes.every((n) => n.fixed)) {
      const crewWinner = state.aliveIds.find((uid) => !state.saboteurIds.includes(uid)) || userId;
      return {
        state: {
          ...state,
          nodes,
          status: 'gameover',
          winnerTeam: 'crew',
          winnerUserId: crewWinner,
          lastLog: 'All 6 nodes restored! Crew wins!',
        },
        changed: true,
        gameOver: true,
        winnerUserId: crewWinner,
      };
    }
    return { state: { ...state, nodes, lastLog: `${nameOf(userId)} worked on ${NODE_LABELS[nodeId] || 'a node'}.` }, changed: true };
  }

  if (input?.action === 'break' && state.status === 'playing' && state.saboteurIds.includes(userId)) {
    const nodeId = Number(input.nodeId);
    const nodes = state.nodes.map((n) => (n.id === nodeId ? { ...n, fixed: false } : n));
    return { state: { ...state, nodes, lastLog: `WARNING: A node just lost power!` }, changed: true };
  }

  if (input?.action === 'call_vote' && state.status === 'playing') {
    return {
      state: {
        ...state,
        status: 'voting',
        votes: {},
        lastLog: `${nameOf(userId)} called an EMERGENCY VOTE! Discuss on voice!`,
      },
      changed: true,
    };
  }

  if (input?.action === 'vote' && state.status === 'voting') {
    const targetId = String(input.targetId || 'skip');
    const votes = { ...state.votes, [userId]: targetId };

    if (Object.keys(votes).length >= state.aliveIds.length) {
      const tally: Record<string, number> = {};
      for (const v of Object.values(votes)) {
        tally[v] = (tally[v] || 0) + 1;
      }
      const sorted = Object.entries(tally).sort((a, b) => b[1] - a[1]);
      const topTarget = sorted[0]?.[0];

      if (!topTarget || topTarget === 'skip') {
        return {
          state: { ...state, status: 'playing', votes: {}, lastLog: 'Vote skipped! Back to the reactor.' },
          changed: true,
        };
      }

      const aliveIds = state.aliveIds.filter((uid) => uid !== topTarget);
      const wasSab = state.saboteurIds.includes(topTarget);
      const remainingSabs = aliveIds.filter((uid) => state.saboteurIds.includes(uid));
      const remainingCrew = aliveIds.filter((uid) => !state.saboteurIds.includes(uid));

      if (remainingSabs.length === 0) {
        const crewWinner = remainingCrew[0];
        return {
          state: {
            ...state,
            aliveIds,
            votes: {},
            status: 'gameover',
            winnerTeam: 'crew',
            winnerUserId: crewWinner,
            lastLog: `${nameOf(topTarget)} WAS a Saboteur! Crew wins!`,
          },
          changed: true,
          gameOver: true,
          winnerUserId: crewWinner,
        };
      }

      if (remainingCrew.length <= remainingSabs.length) {
        const sabWinner = remainingSabs[0];
        return {
          state: {
            ...state,
            aliveIds,
            votes: {},
            status: 'gameover',
            winnerTeam: 'saboteur',
            winnerUserId: sabWinner,
            lastLog: `${nameOf(topTarget)} was ejected — Saboteurs take over!`,
          },
          changed: true,
          gameOver: true,
          winnerUserId: sabWinner,
        };
      }

      return {
        state: {
          ...state,
          aliveIds,
          votes: {},
          status: 'playing',
          lastLog: `${nameOf(topTarget)} was ejected (${wasSab ? 'SABOTEUR!' : 'Innocent Crew'}).`,
        },
        changed: true,
      };
    }

    return { state: { ...state, votes }, changed: true };
  }

  return { state, changed: false };
}
