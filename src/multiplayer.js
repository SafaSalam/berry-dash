// Playing together on the hosted link, through the page's room: everyone
// with the game open sees each other as ghosts, and can race on the same
// course. Works without a room too: then it simply stays offline.
import { readPeers, readyRacers, raceToJoin, standings, ghosts, newRaceId, COUNTDOWN_MS } from './race.js';
import { randomSeed } from './rng.js';

const SEND_EVERY_MS = 80;

export function createMultiplayer({ getState, getName, getSkin, onRaceStart, onChange }) {
  let room = null;
  let players = [];
  let ready = false;
  let race = null; // the start I announced: { id, seed, at }
  let raceId = null; // the race my current/last run belongs to
  let joined = null; // id of the last race I started
  let lastSent = 0;
  let lastKey = '';
  const shown = new Map(); // peer -> smoothed y, so ghosts glide between updates

  function mine() {
    const s = getState();
    return {
      name: getName() || 'Player',
      skin: getSkin(),
      mode: s.mode,
      y: Math.round(s.player.y * 4) / 4,
      duck: s.player.ducking,
      score: Math.floor(s.points),
      dist: Math.round(s.distance),
      ready,
      raceId,
      race,
    };
  }

  // Everyone, with my own entry taken from here rather than the echo.
  function everyone() {
    const me = { peer: 'me', isMe: true, sameTab: true, presence: mine() };
    return readPeers([...(room?.peers() ?? []).filter((p) => !(p.isMe && p.sameTab)), me]);
  }

  function maybeJoin() {
    if (!ready || getState().mode === 'playing') return;
    const r = raceToJoin(players, Date.now());
    if (!r || r.id === joined) return;
    joined = r.id;
    ready = false;
    raceId = r.id;
    onRaceStart(r);
    send(true);
  }

  function send(force = false) {
    if (!room) return;
    const now = Date.now();
    const p = mine();
    const key = `${p.mode}|${p.ready}|${p.raceId}|${p.race?.id}|${p.name}|${p.skin}`;
    if (!force && key === lastKey && now - lastSent < SEND_EVERY_MS) return;
    // While idle there is little to say: send only real changes.
    if (!force && key === lastKey && p.mode !== 'playing') return;
    lastSent = now;
    lastKey = key;
    room.presence(p).catch(() => {});
  }

  (async () => {
    try {
      const host = globalThis.claude;
      room = host && typeof host.use === 'function' ? await host.use('room') : null;
    } catch {
      room = null;
    }
    if (!room) return;
    room.onPeers(() => {
      players = everyone();
      maybeJoin();
      onChange();
    }, () => { room = null; players = []; onChange(); });
    send(true);
    onChange();
  })();

  return {
    get online() { return Boolean(room); },
    get ready() { return ready; },
    get raceId() { return raceId; },
    players() { return players; },
    others() { return players.filter((p) => !p.isMe); },
    racers() { return readyRacers(players); },
    standings() { return standings(players, raceId); },
    setReady(on) {
      ready = Boolean(on);
      players = everyone();
      send(true);
      onChange();
    },
    // Announce a start a few seconds ahead so everyone counts down together.
    startRace() {
      if (!ready) return;
      race = { id: newRaceId(), seed: randomSeed(), at: Date.now() + COUNTDOWN_MS };
      players = everyone();
      send(true);
      maybeJoin();
    },
    // A run that is not part of a race.
    soloRun() { raceId = null; },
    // Call once a frame: sends my state and smooths everyone's ghosts.
    tick(dt) {
      if (!room) return [];
      if (race && Date.now() > race.at + 5000) race = null;
      players = everyone();
      maybeJoin();
      send();
      const s = getState();
      const list = ghosts(players, { raceId, distance: s.distance });
      const k = Math.min(1, dt * 18);
      for (const g of list) {
        const prev = shown.get(g.peer) ?? g.y;
        g.y = prev + (g.y - prev) * k;
        shown.set(g.peer, g.y);
      }
      return list;
    },
  };
}
