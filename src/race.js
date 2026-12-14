// Pure rules for playing together. Everything here reads other players'
// presence, which is untrusted: every field is checked and clamped.
import { cleanName } from './leaderboard.js';
import { SKIN_IDS } from './skins.js';
import { GROUND_Y, PLAYER_H } from './game.js';

export const COUNTDOWN_MS = 3000;
// A start that is this old (or this far ahead) is ignored.
export const START_WINDOW_MS = 10000;

const num = (v, lo, hi, dflt = 0) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dflt);
const str = (v, max = 24) => (typeof v === 'string' && /^[a-z0-9-]{1,24}$/i.test(v) ? v.slice(0, max) : null);

// What we can trust to draw from one peer's presence.
export function readPeer(peer) {
  const p = peer?.presence ?? {};
  const name = cleanName(typeof p.name === 'string' ? p.name : '') || 'Player';
  return {
    peer: peer?.peer ?? '',
    isMe: Boolean(peer?.isMe && peer?.sameTab),
    name,
    skin: SKIN_IDS.includes(p.skin) ? p.skin : 'berry',
    mode: ['ready', 'playing', 'paused', 'over'].includes(p.mode) ? p.mode : 'ready',
    y: num(p.y, -40, GROUND_Y - PLAYER_H, GROUND_Y - PLAYER_H),
    duck: p.duck === true,
    score: Math.floor(num(p.score, 0, 1e7)),
    distance: num(p.dist, 0, 1e8),
    ready: p.ready === true,
    raceId: str(p.raceId),
    race: p.race && typeof p.race === 'object'
      ? { id: str(p.race.id), seed: Math.floor(num(p.race.seed, 0, 2 ** 32 - 1)), at: num(p.race.at, 0, 1e14) }
      : null,
  };
}

export const readPeers = (peers) => (peers ?? []).map(readPeer);

// Players who said "I'm in" and are not mid-run.
export function readyRacers(players) {
  return players.filter((p) => p.ready && p.mode !== 'playing');
}

// The race start to follow, if a ready player announced one recently.
// If two people pressed start at once, everyone picks the same one.
export function raceToJoin(players, now) {
  const starts = players
    .filter((p) => p.race?.id && p.race.at > now - START_WINDOW_MS && p.race.at < now + START_WINDOW_MS)
    .map((p) => p.race)
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return starts[0] ?? null;
}

// Live race standings: best score first; anyone still running ranks above
// a finished player with the same score.
export function standings(players, raceId) {
  if (!raceId) return [];
  return players
    .filter((p) => p.raceId === raceId)
    .map((p) => ({ name: p.name, score: p.score, alive: p.mode === 'playing' || p.mode === 'paused', isMe: p.isMe }))
    .sort((a, b) => b.score - a.score || Number(b.alive) - Number(a.alive));
}

// Other players to draw as see-through ghosts. In a race they sit ahead or
// behind by how far they have run compared to us; otherwise beside us.
export function ghosts(players, me) {
  return players
    .filter((p) => !p.isMe && p.mode === 'playing')
    .filter((p) => !me.raceId || p.raceId === me.raceId)
    .map((p) => ({
      name: p.name, skin: p.skin, y: p.y, duck: p.duck, peer: p.peer,
      dx: me.raceId ? Math.max(-30, Math.min(140, p.distance - me.distance)) : 0,
    }));
}

export function newRaceId(rand = Math.random) {
  return `r${Math.floor(rand() * 36 ** 6).toString(36).padStart(6, '0')}`;
}
